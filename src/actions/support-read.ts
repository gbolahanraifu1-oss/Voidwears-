'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { requireAdmin } from '@/lib/require-admin';

export async function getTicketMessages(ticketId: string) {
  const session = await auth();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error('Ticket not found.');
  if (!session?.user?.id || ticket.userId !== session.user.id) {
    throw new Error('Not authorized.');
  }

  const messages = await prisma.supportMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: 'asc' },
  });

  return { messages, status: ticket.status };
}

export async function getMyTickets() {
  const session = await auth();
  if (!session?.user?.id) return [];
  return prisma.supportTicket.findMany({
    where: { userId: session.user.id },
    include: { product: true, messages: { orderBy: { createdAt: 'asc' } } },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getAdminTicketMessages(ticketId: string) {
  await requireAdmin();
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: { user: true },
  });
  if (!ticket) throw new Error('Ticket not found.');

  const messages = await prisma.supportMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: 'asc' },
  });

  return { messages, status: ticket.status, user: ticket.user };
}

export async function getAdminTicketList() {
  await requireAdmin();
  return prisma.supportTicket.findMany({
    include: {
      user: true,
      product: true,
      order: true,
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });
}
