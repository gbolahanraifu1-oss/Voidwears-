'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-admin';

async function recomputeOrderStatus(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  if (order.status === 'completed' || order.status === 'refunded') return;

  const statuses = order.items.map((i) => i.itemStatus);
  const allApproved = statuses.every((s) => s === 'approved');
  const allRejected = statuses.every((s) => s === 'rejected');
  const anyRejected = statuses.some((s) => s === 'rejected');
  const anyApproved = statuses.some((s) => s === 'approved');

  let next = order.status;
  if (allApproved) next = 'approved';
  else if (allRejected) next = 'rejected';
  else if (anyApproved && anyRejected) next = 'partially_refunded';

  if (next !== order.status) {
    await prisma.order.update({ where: { id: orderId }, data: { status: next } });
  }
}

export async function approveOrder(orderId: string, deliveryDate: string) {
  await requireAdmin();
  const date = new Date(deliveryDate);
  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { status: 'approved', deliveryDate: date } }),
    prisma.orderItem.updateMany({ where: { orderId }, data: { itemStatus: 'approved' } }),
  ]);
  revalidatePath('/admin/orders');
  revalidatePath('/account');
}

export async function markOrderUnavailable(orderId: string, reason: string) {
  await requireAdmin();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error('Order not found.');

  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { status: 'rejected' } }),
    prisma.orderItem.updateMany({ where: { orderId }, data: { itemStatus: 'rejected' } }),
    prisma.refund.create({
      data: {
        orderId,
        userId: order.userId,
        actualPaymentMade: order.totalPaid,
        refundAmountDue: order.totalPaid,
        reason: reason || 'Marked unavailable by admin after vendor check.',
        status: 'pending',
      },
    }),
  ]);

  revalidatePath('/admin/orders');
  revalidatePath('/admin/refunds');
  revalidatePath('/account');
}

export async function rejectOrderItem(orderItemId: string, reason: string) {
  await requireAdmin();
  const item = await prisma.orderItem.findUnique({ where: { id: orderItemId }, include: { order: true } });
  if (!item) throw new Error('Order item not found.');

  const refundAmount = item.unitPrice * item.quantity;

  await prisma.$transaction([
    prisma.orderItem.update({ where: { id: orderItemId }, data: { itemStatus: 'rejected' } }),
    prisma.refund.create({
      data: {
        orderId: item.orderId,
        userId: item.order.userId,
        orderItemId: item.id,
        actualPaymentMade: refundAmount,
        refundAmountDue: refundAmount,
        reason: reason || 'Item unavailable after vendor check.',
        status: 'pending',
      },
    }),
  ]);

  await recomputeOrderStatus(item.orderId);
  revalidatePath('/admin/orders');
  revalidatePath('/admin/refunds');
}

export async function markOrderDelivered(orderId: string) {
  await requireAdmin();
  await prisma.order.update({ where: { id: orderId }, data: { status: 'completed' } });
  revalidatePath('/admin/orders');
  revalidatePath('/account');
}
