import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/admin-session';

export const dynamic = 'force-dynamic';

/**
 * Lightweight polling endpoint used by SupportThread (customer /support page and the
 * admin support console) to refresh a ticket's messages every ~4s. Intentionally plain
 * GET + JSON rather than a websocket, per the project's realtime-lite approach.
 */
export async function GET(_req: NextRequest, { params }: { params: { ticketId: string } }) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: params.ticketId } });
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const session = await auth();
  const isOwner = !!session?.user?.id && session.user.id === ticket.userId;

  let isAdmin = false;
  if (!isOwner) {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    const payload = await verifyAdminSessionToken(token);
    if (payload) {
      const admin = await prisma.user.findUnique({ where: { id: payload.adminId } });
      isAdmin = !!admin?.isAdmin;
    }
  }

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const messages = await prisma.supportMessage.findMany({
    where: { ticketId: params.ticketId },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ messages, status: ticket.status });
}
