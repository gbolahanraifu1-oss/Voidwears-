'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { dicebearAvatarUrl } from '@/lib/utils';

export interface ThreadMessage {
  id: string;
  senderRole: 'customer' | 'admin';
  messageText: string;
  createdAt: string | Date;
}

const POLL_MS = 4000;

export function SupportThread({
  ticketId,
  mode,
  initialMessages,
  initialStatus,
  customerAvatarSeed,
  onSend,
  heightClassName = 'h-[420px]',
}: {
  ticketId: string;
  /** Which side is viewing this thread — flips bubble alignment and who "Support" avatar refers to. */
  mode: 'customer' | 'admin';
  initialMessages: ThreadMessage[];
  initialStatus: string;
  /** Seed used to render the customer's avatar bubble (their user id works well). */
  customerAvatarSeed: string;
  /** Server action (or wrapper) that actually persists the message; SupportThread stays transport-agnostic. */
  onSend: (ticketId: string, text: string) => Promise<{ error?: string; success?: boolean }>;
  heightClassName?: string;
}) {
  const [messages, setMessages] = useState<ThreadMessage[]>(initialMessages);
  const [status, setStatus] = useState(initialStatus);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch(`/api/support/${ticketId}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setMessages(data.messages ?? []);
          setStatus(data.status ?? status);
        }
      } catch {
        /* no-op — next poll will retry */
      }
    }
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    const text = draft.trim();
    if (!text || sending) return;
    setError('');
    setSending(true);
    const result = await onSend(ticketId, text);
    setSending(false);
    if (result.error) {
      setError(result.error);
      if (result.error.toLowerCase().includes('blocked')) setStatus('blocked');
      return;
    }
    setDraft('');
    try {
      const res = await fetch(`/api/support/${ticketId}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
        setStatus(data.status ?? status);
      }
    } catch {
      /* next poll covers it */
    }
  }

  const blocked = status === 'blocked';

  return (
    <div className={`flex flex-col ${heightClassName}`}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-none">
        {messages.length === 0 ? (
          <p className="text-xs text-neutral-500 text-center mt-6">
            {mode === 'customer' ? 'Say hello — our team usually replies within a few hours.' : 'No messages yet.'}
          </p>
        ) : null}
        {messages.map((m) => {
          const isSelf = mode === 'customer' ? m.senderRole === 'customer' : m.senderRole === 'admin';
          const avatarSeed = m.senderRole === 'customer' ? customerAvatarSeed : 'voidwears-support';
          return (
            <div key={m.id} className={`flex items-end gap-2 ${isSelf ? 'flex-row-reverse' : ''}`}>
              <div className="relative w-7 h-7 rounded-full overflow-hidden border border-void-border bg-void-card2 flex-shrink-0">
                <Image src={dicebearAvatarUrl(avatarSeed)} alt={m.senderRole} fill sizes="28px" className="object-cover" />
              </div>
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                  isSelf ? 'bg-accent text-black rounded-br-sm' : 'bg-void-card2 border border-void-border text-neutral-100 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.messageText}</p>
                <p className={`text-[9px] mt-1 ${isSelf ? 'text-black/60' : 'text-neutral-500'}`}>
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {blocked ? (
        <div className="px-4 py-3 text-xs text-red-400 border-t border-void-border bg-red-500/5">
          This conversation has been blocked by support.
        </div>
      ) : (
        <div className="p-3 border-t border-void-border">
          {error ? <p className="text-[11px] text-red-400 mb-1.5">{error}</p> : null}
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message…"
              disabled={sending}
              className="flex-1 bg-void-surface border border-void-border rounded-full px-3.5 py-2.5 text-sm outline-none focus:border-accent transition-colors disabled:opacity-60"
            />
            <button
              onClick={handleSend}
              disabled={sending || !draft.trim()}
              className="bg-accent text-black rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 disabled:opacity-40"
              aria-label="Send"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
