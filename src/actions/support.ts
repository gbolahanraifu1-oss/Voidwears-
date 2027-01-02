'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { requireAdmin } from '@/lib/require-admin';
import type { ActionResult } from './auth';

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error('You must be signed in.');
  return session.user.id;
}

/** Returns the customer's single open general-support ticket, creating one if needed. */
export async function getOrCreateGeneralTicket() {
  const userId = await requireUserId();

  let ticket = await prisma.supportTicket.findFirst({
    where: { userId, ticketType: 'general', status: { in: ['open'] } },
    orderBy: { createdAt: 'desc' },
  });

  if (!ticket) {
    ticket = await prisma.supportTicket.create({
      data: { userId, ticketType: 'general', status: 'open' },
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { avatarUrl: true },
  });

  return { ...ticket, avatarUrl: user?.avatarUrl ?? null };
}

export async function createRestockRequestTicket(clothesId: string): Promise<ActionResult> {
  const userId = await requireUserId();

  const existing = await prisma.supportTicket.findFirst({
    where: { userId, ticketType: 'restock_request', clothesId, status: 'open' },
  });
  if (existing) return { success: true };

  await prisma.supportTicket.create({
    data: {
      userId,
      ticketType: 'restock_request',
      clothesId,
      status: 'open',
      adminHasUnread: true,
    },
  });

  revalidatePath('/support');
  revalidatePath('/admin/support');
  revalidatePath('/admin/out-of-stock');
  return { success: true };
}

export async function sendCustomerMessage(ticketId: string, messageText: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const trimmed = messageText.trim();
  if (!trimmed) return { error: 'Message cannot be empty.' };

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket || ticket.userId !== userId) return { error: 'Ticket not found.' };

  if (ticket.status === 'blocked') {
    return { error: 'This conversation has been blocked by support.' };
  }

  await prisma.$transaction([
    prisma.supportMessage.create({
      data: { ticketId, senderRole: 'customer', messageText: trimmed },
    }),
    prisma.supportTicket.update({
      where: { id: ticketId },
      data: { adminHasUnread: true, status: ticket.status === 'closed' ? 'open' : ticket.status },
    }),
  ]);

  revalidatePath('/support');
  revalidatePath('/admin/support');
  return { success: true };
}

export async function markTicketReadByUser(ticketId: string) {
  const userId = await requireUserId();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket || ticket.userId !== userId) return;
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { userHasUnread: false } });
}

export async function getUnreadSupportCount(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;
  const count = await prisma.supportTicket.count({
    where: { userId: session.user.id, userHasUnread: true },
  });
  return count;
}

// ---------- Admin side ----------

export async function adminReply(ticketId: string, messageText: string): Promise<ActionResult> {
  await requireAdmin();
  const trimmed = messageText.trim();
  if (!trimmed) return { error: 'Message cannot be empty.' };

  await prisma.$transaction([
    prisma.supportMessage.create({ data: { ticketId, senderRole: 'admin', messageText: trimmed } }),
    prisma.supportTicket.update({
      where: { id: ticketId },
      data: { userHasUnread: true, adminHasUnread: false },
    }),
  ]);

  revalidatePath('/admin/support');
  revalidatePath('/support');
  return { success: true };
}

export async function closeTicket(ticketId: string) {
  await requireAdmin();
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: 'closed' } });
  revalidatePath('/admin/support');
}

export async function blockTicket(ticketId: string) {
  await requireAdmin();
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: 'blocked' } });
  revalidatePath('/admin/support');
}

export async function reopenTicket(ticketId: string) {
  await requireAdmin();
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: 'open' } });
  revalidatePath('/admin/support');
}

/** Permanently delete a ticket + all its messages (cascade). Gone from admin and user. */
export async function deleteTicket(ticketId: string) {
  await requireAdmin();
  await prisma.supportTicket.delete({ where: { id: ticketId } });
  revalidatePath('/admin/support');
  revalidatePath('/support');
}

export async function getAdminUnreadCount(): Promise<number> {
  const count = await prisma.supportTicket.count({ where: { adminHasUnread: true } });
  return count;
}
