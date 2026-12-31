import { getAdminTicketList, getAdminTicketMessages } from '@/actions/support-read';
import { AdminSupportClient, type AdminTicketSummary } from '@/components/admin/AdminSupportClient';

export const dynamic = 'force-dynamic';

export default async function AdminSupportPage() {
  const rawTickets = await getAdminTicketList();

  // Unread-first, then most recently active — so the admin lands on what needs attention.
  const sorted = [...rawTickets].sort((a, b) => {
    if (a.adminHasUnread !== b.adminHasUnread) return a.adminHasUnread ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const tickets: AdminTicketSummary[] = sorted.map((t) => ({
    id: t.id,
    userId: t.userId,
    userName: t.user.name,
    userEmail: t.user.email,
    ticketType: t.ticketType,
    status: t.status,
    adminHasUnread: t.adminHasUnread,
    productName: t.product?.name ?? null,
    clothesId: t.clothesId,
    orderPurchaseId: t.order?.purchaseId ?? null,
    lastMessage: t.messages[0]?.messageText ?? null,
    updatedAt: t.updatedAt.toISOString(),
  }));

  const initialTicketId = tickets[0]?.id ?? null;
  let initialMessages: { id: string; senderRole: 'customer' | 'admin'; messageText: string; createdAt: string }[] = [];
  let initialStatus = tickets[0]?.status ?? 'open';

  if (initialTicketId) {
    const data = await getAdminTicketMessages(initialTicketId);
    initialMessages = data.messages.map((m) => ({
      id: m.id,
      senderRole: m.senderRole,
      messageText: m.messageText,
      createdAt: m.createdAt.toISOString(),
    }));
    initialStatus = data.status;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Support</h1>
      <p className="text-sm text-neutral-500 mb-8">Reply to customers, close resolved threads, or block abusive ones.</p>

      <AdminSupportClient
        tickets={tickets}
        initialTicketId={initialTicketId}
        initialMessages={initialMessages}
        initialStatus={initialStatus}
      />
    </div>
  );
}
