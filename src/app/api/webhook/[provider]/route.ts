import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getProviderByName } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const provider = getProviderByName(params.provider);
  if (!provider) {
    return NextResponse.json({ error: `Unknown payment provider "${params.provider}"` }, { status: 404 });
  }

  const rawBody = await req.text();

  // 1. Verify the gateway's signature — never trust an unsigned/unverifiable webhook.
  const validSignature = provider.verifyWebhookSignature(rawBody, req.headers);
  if (!validSignature) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const event = provider.parseWebhookEvent(rawBody);
  if (!event) {
    // Event type we don't act on (e.g. a non-payment event) — acknowledge and ignore.
    return NextResponse.json({ received: true });
  }

  const order = await prisma.order.findUnique({
    where: { paymentRef: event.reference },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: 'Order not found for this reference' }, { status: 404 });
  }

  // Idempotency / anti-double-charge: only an order still awaiting payment can be transitioned.
  // A retried or duplicate webhook delivery for an already-processed order is a no-op.
  if (order.status !== 'awaiting_payment') {
    return NextResponse.json({ received: true, alreadyProcessed: true });
  }

  if (event.status === 'failed') {
    await prisma.order.update({ where: { id: order.id }, data: { status: 'payment_failed' } });
    return NextResponse.json({ received: true });
  }

  // event.status === 'success' — atomically decrement stock for every line item, inside one
  // transaction per order. If ANY item can't be fulfilled (e.g. a race with another buyer),
  // the whole order transaction rolls back and the order is flagged for a refund instead of
  // silently overselling.
  try {
    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        if (item.colorId) {
          const result = await tx.productColor.updateMany({
            where: { id: item.colorId, stockQty: { gte: item.quantity } },
            data: { stockQty: { decrement: item.quantity } },
          });
          if (result.count !== 1) {
            throw new Error(`Insufficient stock for color ${item.colorId}`);
          }
        } else {
          const result = await tx.product.updateMany({
            where: { id: item.productId, stockQty: { gte: item.quantity } },
            data: { stockQty: { decrement: item.quantity } },
          });
          if (result.count !== 1) {
            throw new Error(`Insufficient stock for product ${item.productId}`);
          }
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'pending_vendor_check' },
      });
    });
  } catch (err) {
    // Payment succeeded but stock could not be reserved — auto-raise a refund instead of
    // leaving the customer's money unaccounted for.
    await prisma.$transaction([
      prisma.order.update({ where: { id: order.id }, data: { status: 'rejected' } }),
      prisma.refund.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          actualPaymentMade: order.totalPaid,
          refundAmountDue: order.totalPaid,
          reason: 'Item went out of stock before vendor confirmation (auto-flagged by webhook).',
          status: 'pending',
        },
      }),
    ]);
    return NextResponse.json({ received: true, flaggedForRefund: true });
  }

  return NextResponse.json({ received: true });
}
