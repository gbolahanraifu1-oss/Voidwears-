'use client';

import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { SupportThread, type ThreadMessage } from '@/components/SupportThread';

interface OtherTicket {
  id: string;
  ticketType: string;
  status: string;
  productName: string | null;
  clothesId: string | null;
  lastMessage: string | null;
  updatedAt: string;
}

export function SupportPageClient({
  ticketId,
  initialMessages,
  initialStatus,
  customerAvatarSeed,
  otherTickets,
  sendAction,
}: {
  ticketId: string;
  initialMessages: ThreadMessage[];
  initialStatus: string;
  customerAvatarSeed: string;
  otherTickets: OtherTicket[];
  sendAction: (ticketId: string, text: string) => Promise<{ error?: string; success?: boolean }>;
}) {
  const [activeTicketId, setActiveTicketId] = useState(ticketId);

  const allTickets = [
    { id: ticketId, label: 'General Support', status: initialStatus, subtitle: null as string | null },
    ...otherTickets.map((t) => ({
      id: t.id,
      label: t.ticketType === 'restock_request' ? 'Restock Request' : t.ticketType === 'refund' ? 'Refund' : 'Support',
      status: t.status,
      subtitle: t.productName ? `${t.productName}${t.clothesId ? ` (#${t.clothesId})` : ''}` : null,
    })),
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5">
      {allTickets.length > 1 ? (
        <div className="space-y-2">
          {allTickets.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTicketId(t.id)}
              className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors ${
                activeTicketId === t.id
                  ? 'border-accent/40 bg-accent/10'
                  : 'border-void-border bg-void-card hover:border-neutral-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium truncate">{t.label}</span>
                <Badge
                  tone={t.status === 'blocked' ? 'danger' : t.status === 'open' ? 'accent' : 'neutral'}
                  className="flex-shrink-0"
                >
                  {t.status}
                </Badge>
              </div>
              {t.subtitle ? <p className="text-[10px] text-neutral-500 truncate mt-0.5">{t.subtitle}</p> : null}
            </button>
          ))}
        </div>
      ) : null}

      <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
        <div className="px-4 py-3 border-b border-void-border bg-void-surface flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse-glow" />
          <p className="text-sm font-semibold">VoidWears Support</p>
        </div>
        <SupportThread
          key={activeTicketId}
          ticketId={activeTicketId}
          mode="customer"
          initialMessages={activeTicketId === ticketId ? initialMessages : []}
          initialStatus={allTickets.find((t) => t.id === activeTicketId)?.status ?? 'open'}
          customerAvatarSeed={customerAvatarSeed}
          onSend={sendAction}
          heightClassName="h-[520px]"
        />
      </div>
    </div>
  );
}
