import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getOrCreateGeneralTicket, sendCustomerMessage } from '@/actions/support';
import { SupportPageClient } from '@/components/SupportPageClient';

export const dynamic = 'force-dynamic';

export default async function SupportPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth');
  }

  const generalTicket = await getOrCreateGeneralTicket();

  const [messages, otherTickets] = await Promise.all([
    prisma.supportMessage.findMany({ where: { ticketId: generalTicket.id }, orderBy: { createdAt: 'asc' } }),
    prisma.supportTicket.findMany({
      where: { userId: session.user.id, id: { not: generalTicket.id } },
      include: { product: true, messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold mb-2">Support</h1>
      <p className="text-sm text-neutral-400 mb-8">
        Chat with the VoidWears team about orders, restocks, or anything else.
      </p>

      <SupportPageClient
        ticketId={generalTicket.id}
        initialMessages={messages.map((m) => ({
          id: m.id,
          senderRole: m.senderRole,
          messageText: m.messageText,
          createdAt: m.createdAt.toISOString(),
        }))}
        initialStatus={generalTicket.status}
        customerAvatarSeed={session.user.id}
        otherTickets={otherTickets.map((t) => ({
          id: t.id,
          ticketType: t.ticketType,
          status: t.status,
          productName: t.product?.name ?? null,
          clothesId: t.clothesId,
          lastMessage: t.messages[t.messages.length - 1]?.messageText ?? null,
          updatedAt: t.updatedAt.toISOString(),
        }))}
        sendAction={sendCustomerMessage}
      />
    </div>
  );
}
