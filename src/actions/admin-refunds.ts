'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-admin';
import type { ActionResult } from './auth';

export async function updateRefund(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const refundId = String(formData.get('refundId') || '');
  const status = String(formData.get('status') || 'pending') as 'pending' | 'processing' | 'refunded';
  const bankName = String(formData.get('bankName') || '').trim() || null;
  const accountNumber = String(formData.get('accountNumber') || '').trim() || null;
  const accountName = String(formData.get('accountName') || '').trim() || null;
  const refundAmountDueStr = String(formData.get('refundAmountDue') || '');

  if (!refundId) return { error: 'Missing refund id.' };

  const data: any = { status, bankName, accountNumber, accountName };
  if (refundAmountDueStr) {
    const n = Number(refundAmountDueStr);
    if (!isNaN(n)) data.refundAmountDue = Math.round(n * 100);
  }

  await prisma.refund.update({ where: { id: refundId }, data });

  if (status === 'refunded') {
    const refund = await prisma.refund.findUnique({ where: { id: refundId } });
    if (refund) {
      await prisma.order.update({ where: { id: refund.orderId }, data: { status: 'refunded' } });
    }
  }

  revalidatePath('/admin/refunds');
  revalidatePath('/account');
  return { success: true };
}
