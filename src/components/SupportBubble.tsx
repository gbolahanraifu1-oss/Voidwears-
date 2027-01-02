'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  getOrCreateGeneralTicket,
  sendCustomerMessage,
  markTicketReadByUser,
  getUnreadSupportCount,
} from '@/actions/support';
import { getTicketMessages } from '@/actions/support-read';
import { SupportThread, type ThreadMessage } from '@/components/SupportThread';

const POLL_MS = 4000;

export function SupportBubble({
  isAuthenticated,
  customerAvatarUrl,
}: {
  isAuthenticated: boolean;
  customerAvatarUrl?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<ThreadMessage[]>([]);
  const [initialStatus, setInitialStatus] = useState('open');
  const [customerSeed, setCustomerSeed] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null | undefined>(customerAvatarUrl);
  const [mounted, setMounted] = useState(false);

  // Ensure bubble only renders after client mount (avoids hydration flash / missing on refresh)
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    async function poll() {
      try {
        const count = await getUnreadSupportCount();
        if (active) setUnread(count);
      } catch {
        /* no-op */
      }
    }
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [isAuthenticated]);

  async function handleOpen() {
    if (!isAuthenticated) {
      router.push('/auth');
      return;
    }
    setOpen(true);
    setUnread(0);
    try {
      const ticket = await getOrCreateGeneralTicket();
      setCustomerSeed(ticket.userId);
      setTicketId(ticket.id);
      setInitialStatus(ticket.status);
      if ((ticket as { avatarUrl?: string | null }).avatarUrl) {
        setAvatarUrl((ticket as { avatarUrl?: string | null }).avatarUrl);
      }
      await markTicketReadByUser(ticket.id);
      const result = await getTicketMessages(ticket.id);
      setInitialMessages(result.messages);
      setInitialStatus(result.status);
    } catch {
      /* stay open with loading state */
    }
  }

  if (!mounted) return null;

  return (
    <>
      {/* Fixed with very high z-index so scroll never hides it */}
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Open support chat"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          width: 56,
          height: 56,
        }}
        className="rounded-full bg-accent text-black shadow-glow flex items-center justify-center hover:scale-105 transition-transform"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.03 2 11c0 2.4 1.07 4.57 2.82 6.18L4 22l5.1-1.6c.9.26 1.87.4 2.9.4 5.52 0 10-4.03 10-9S17.52 2 12 2z" />
        </svg>
        {unread > 0 ? (
          <span className="absolute -top-1 -right-1 bg-white text-black text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-void-bg">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          style={{
            position: 'fixed',
            bottom: 96,
            right: 24,
            zIndex: 9999,
            width: 'min(90vw, 24rem)',
          }}
          className="bg-void-card border border-void-border rounded-2xl shadow-card flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-void-border bg-void-surface">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse-glow" />
              <p className="text-sm font-semibold">Void Wears Support</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-neutral-400 hover:text-white text-lg leading-none"
            >
              &times;
            </button>
          </div>

          {ticketId ? (
            <SupportThread
              ticketId={ticketId}
              mode="customer"
              initialMessages={initialMessages}
              initialStatus={initialStatus}
              customerAvatarSeed={customerSeed}
              customerAvatarUrl={avatarUrl}
              onSend={sendCustomerMessage}
              heightClassName="h-[420px]"
            />
          ) : (
            <div className="h-[420px] flex items-center justify-center text-xs text-neutral-500">Loading…</div>
          )}
        </div>
      ) : null}
    </>
  );
}
