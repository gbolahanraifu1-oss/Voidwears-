'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function addToCart(params: {
  productId: string;
  colorId?: string | null;
  size?: string | null;
  quantity?: number;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'AUTH_REQUIRED' as const };
  }

  const userId = session.user.id;
  const quantity = Math.max(1, params.quantity ?? 1);

  const existing = await prisma.cartItem.findFirst({
    where: {
      userId,
      productId: params.productId,
      colorId: params.colorId ?? null,
      size: params.size ?? null,
    },
  });

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        userId,
        productId: params.productId,
        colorId: params.colorId ?? null,
        size: params.size ?? null,
        quantity,
      },
    });
  }

  revalidatePath('/cart');
  revalidatePath('/account');
  return { success: true as const };
}

export async function updateCartItemQuantity(cartItemId: string, quantity: number) {
  const session = await auth();
  if (!session?.user?.id) throw new Error('You must be signed in.');
  const userId = session.user.id;

  const item = await prisma.cartItem.findUnique({ where: { id: cartItemId } });
  if (!item || item.userId !== userId) throw new Error('Cart item not found.');

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: cartItemId } });
  } else {
    await prisma.cartItem.update({ where: { id: cartItemId }, data: { quantity } });
  }

  revalidatePath('/cart');
  return { success: true };
}

export async function removeCartItem(cartItemId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error('You must be signed in.');
  const userId = session.user.id;

  const item = await prisma.cartItem.findUnique({ where: { id: cartItemId } });
  if (!item || item.userId !== userId) throw new Error('Cart item not found.');

  await prisma.cartItem.delete({ where: { id: cartItemId } });
  revalidatePath('/cart');
  revalidatePath('/account');
  return { success: true };
}

export async function getCartCount(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;
  const result = await prisma.cartItem.aggregate({
    where: { userId: session.user.id },
    _sum: { quantity: true },
  });
  return result._sum.quantity ?? 0;
}