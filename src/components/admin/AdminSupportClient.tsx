'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Badge } from '@/components/Badge';
import { SupportThread, type ThreadMessage } from '@/components/SupportThread';
import { dicebearAvatarUrl } from '@/lib/utils';
import { adminReply, closeTicket, blockTicket, reopenTicket, deleteTicket } from '@/actions/support';
import { getAdminTicketMessages } from '@/actions/support-read';

export interface AdminTicketSummary {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  ticketType: string;
  status: string;
  adminHasUnread: boolean;
  productName: string | null;
  clothesId: string | null;
  orderPurchaseId: string | null;
  lastMessage: string | null;
  updatedAt: string;
}

const FILTERS = ['all', 'open', 'closed', 'blocked'] as const;

function typeLabel(t: string) {
  if (t === 'restock_request') return 'Restock Request';
  if (t === 'refund') return 'Refund';
  return 'General';
}

function statusTone(status: string): 'accent' | 'neutral' | 'danger' | 'warning' {
  if (status === 'open') return 'accent';
  if (status === 'blocked') return 'danger';
  return 'neutral';
}

export function AdminSupportClient({
  tickets,
  initialTicketId,
  initialMessages,
  initialStatus,
}: {
  tickets: AdminTicketSummary[];
  initialTicketId: string | null;
  initialMessages: ThreadMessage[];
  initialStatus: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [activeTicketId, setActiveTicketId] = useState<string | null>(initialTicketId);
  const [activeMessages, setActiveMessages] = useState<ThreadMessage[]>(initialMessages);
  const [activeStatus, setActiveStatus] = useState(initialStatus);
  const [loadingTicket, setLoadingTicket] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(
    () => (filter === 'all' ? tickets : tickets.filter((t) => t.status === filter)),
    [tickets, filter]
  );

  const activeTicket = tickets.find((t) => t.id === activeTicketId) ?? null;

  function selectTicket(ticketId: string) {
    if (ticketId === activeTicketId) return;
    setActiveTicketId(ticketId);
    setLoadingTicket(true);
    startTransition(async () => {
      try {
        const data = await getAdminTicketMessages(ticketId);
        setActiveMessages(
          data.messages.map((m) => ({
            id: m.id,
            senderRole: m.senderRole,
            messageText: m.messageText,
            createdAt: m.createdAt,
          }))
        );
        setActiveStatus(data.status);
      } finally {
        setLoadingTicket(false);
      }
    });
  }

  function runTicketAction(action: (ticketId: string) => Promise<unknown>, nextStatus: string) {
    if (!activeTicketId) return;
    startTransition(async () => {
      await action(activeTicketId);
      setActiveStatus(nextStatus);
      router.refresh();
    });
  }

  async function handleSend(ticketId: string, text: string) {
    return adminReply(ticketId, text);
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[280px_1fr] gap-5">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                filter === f ? 'bg-accent/15 border border-accent/30 text-accent' : 'text-neutral-400 hover:text-white border border-void-border'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-neutral-500 text-center py-8">No tickets here.</p>
          ) : (
            filtered.map((t) => (
              <button
                key={t.id}
                onClick={() => selectTicket(t.id)}
                className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors ${
                  activeTicketId === t.id
                    ? 'border-accent/40 bg-accent/10'
                    : 'border-void-border bg-void-card hover:border-neutral-500'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="relative w-8 h-8 rounded-full overflow-hidden border border-void-border bg-void-card2 flex-shrink-0">
                    <Image src={dicebearAvatarUrl(t.userId)} alt={t.userName} fill sizes="32px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{t.userName}</span>
                      {t.adminHasUnread ? <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" /> : null}
                    </div>
                    <p className="text-[10px] text-neutral-500 truncate">
                      {typeLabel(t.ticketType)}
                      {t.productName ? ` · ${t.productName}` : ''}
                      {t.orderPurchaseId ? ` · #${t.orderPurchaseId}` : ''}
                    </p>
                    {t.lastMessage ? (
                      <p className="text-[11px] text-neutral-400 truncate mt-0.5">{t.lastMessage}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                  <span className="text-[9px] text-neutral-600">{new Date(t.updatedAt).toLocaleDateString()}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
        {!activeTicket ? (
          <div className="h-[520px] flex items-center justify-center">
            <p className="text-sm text-neutral-500">Select a ticket to view the conversation.</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 border-b border-void-border bg-void-surface flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{activeTicket.userName}</p>
                <p className="text-[10px] text-neutral-500">
                  {activeTicket.userEmail} · {typeLabel(activeTicket.ticketType)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={statusTone(activeStatus)}>{activeStatus}</Badge>
                {activeStatus !== 'closed' ? (
                  <button
                    onClick={() => runTicketAction(closeTicket, 'closed')}
                    disabled={isPending}
                    className="rounded-full border border-void-border px-3 py-1.5 text-[10px] uppercase tracking-wider text-neutral-200 hover:border-accent disabled:opacity-40"
                  >
                    Close
                  </button>
                ) : null}
                {activeStatus !== 'blocked' ? (
                  <button
                    onClick={() => runTicketAction(blockTicket, 'blocked')}
                    disabled={isPending}
                    className="rounded-full border border-red-500/40 px-3 py-1.5 text-[10px] uppercase tracking-wider text-red-400 hover:bg-red-500/10 disabled:opacity-40"
                  >
                    Block
                  </button>
                ) : null}
                {activeStatus !== 'open' ? (
                  <button
                    onClick={() => runTicketAction(reopenTicket, 'open')}
                    disabled={isPending}
                    className="rounded-full border border-accent/40 px-3 py-1.5 text-[10px] uppercase tracking-wider text-accent hover:bg-accent/10 disabled:opacity-40"
                  >
                    Reopen
                  </button>
                ) : null}
                <button
                  onClick={() => {
                    if (!activeTicketId) return;
                    if (!confirm('Delete this ticket permanently? This cannot be undone.')) return;
                    startTransition(async () => {
                      await deleteTicket(activeTicketId);
                      setActiveTicketId(null);
                      setActiveMessages([]);
                      router.refresh();
                    });
                  }}
                  disabled={isPending}
                  className="rounded-full border border-red-500/60 px-3 py-1.5 text-[10px] uppercase tracking-wider text-red-400 hover:bg-red-500/15 disabled:opacity-40"
                >
                  Delete
                </button>
              </div>
            </div>
            {loadingTicket ? (
              <div className="h-[460px] flex items-center justify-center">
                <p className="text-xs text-neutral-500">Loading…</p>
              </div>
            ) : (
              <SupportThread
                key={activeTicket.id}
                ticketId={activeTicket.id}
                mode="admin"
                initialMessages={activeMessages}
                initialStatus={activeStatus}
                customerAvatarSeed={activeTicket.userId}
                onSend={handleSend}
                heightClassName="h-[460px]"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
