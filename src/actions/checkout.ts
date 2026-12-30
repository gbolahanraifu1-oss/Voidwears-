'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { getPaymentProvider, getActiveProviderName } from '@/lib/payments';
import { generateHumanId } from '@/lib/utils';
import type { ActionResult } from './auth';

const PROVIDER_ENV_HINTS: Record<string, string> = {
  paystack: 'PAYSTACK_SECRET_KEY',
  flutterwave: 'FLUTTERWAVE_SECRET_KEY',
  stripe: 'STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET',
};

export async function initiateCheckout(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: 'You must be signed in to check out.' };

  const deliveryLocation = String(formData.get('deliveryLocation') || '').trim();
  const houseDetails = String(formData.get('houseDetails') || '').trim() || null;
  const phone = String(formData.get('phone') || '').trim();
  const sameAsPhone = formData.get('sameAsPhone') === 'on';
  const whatsappRaw = String(formData.get('whatsapp') || '').trim();
  const whatsapp = sameAsPhone ? phone : whatsappRaw;

  if (!deliveryLocation || !phone || !whatsapp) {
    return { error: 'Delivery location, phone and WhatsApp number are required.' };
  }

  // Re-read the LIVE cart from the DB right before charging — never trust client state.
  const cartItems = await prisma.cartItem.findMany({
    where: { userId: session.user.id },
    include: { product: true, color: true },
  });

  if (cartItems.length === 0) {
    return { error: 'Your cart is empty.' };
  }

  // Re-check live stock immediately before charging, excluding anything no longer available.
  const insufficient: string[] = [];
  for (const item of cartItems) {
    if (!item.product.isActive) {
      insufficient.push(item.product.name);
      continue;
    }
    const availableStock = item.colorId && item.color ? item.color.stockQty : item.product.stockQty;
    const isOos = item.product.manualOos || availableStock <= 0;
    if (isOos || item.quantity > availableStock) {
      insufficient.push(item.product.name);
    }
  }

  if (insufficient.length > 0) {
    return {
      error: `These items no longer have enough stock, please update your cart: ${insufficient.join(', ')}`,
    };
  }

  const providerName = getActiveProviderName();
  let provider;
  try {
    provider = getPaymentProvider();
  } catch (e: any) {
    return { error: e.message };
  }

  if (!provider.isConfigured()) {
    return {
      error: `Payment provider ${providerName} is not configured — set ${PROVIDER_ENV_HINTS[providerName] ?? `${providerName.toUpperCase()}_SECRET_KEY`} in your environment.`,
    };
  }

  const totalPaid = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const purchaseId = generateHumanId('PO');
  const paymentRef = `${purchaseId}-${Date.now()}`;

  const order = await prisma.order.create({
    data: {
      purchaseId,
      userId: session.user.id,
      paymentRef,
      paymentProvider: providerName,
      totalPaid,
      deliveryLocation,
      houseDetails,
      phone,
      whatsapp,
      status: 'awaiting_payment',
      items: {
        create: cartItems.map((item) => ({
          productId: item.productId,
          colorId: item.colorId,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
      },
    },
  });

  let redirectUrl: string;
  try {
    const result = await provider.initCheckout({
      amountKobo: totalPaid,
      email: session.user.email as string,
      reference: paymentRef,
      metadata: { orderId: order.id, purchaseId },
    });
    redirectUrl = result.redirectUrl;
  } catch (e: any) {
    await prisma.order.update({ where: { id: order.id }, data: { status: 'payment_failed' } });
    return { error: `Could not start payment: ${e.message}` };
  }

  // Clear the cart now that it has been converted into an order awaiting payment.
  await prisma.cartItem.deleteMany({ where: { userId: session.user.id } });

  redirect(redirectUrl);
}
