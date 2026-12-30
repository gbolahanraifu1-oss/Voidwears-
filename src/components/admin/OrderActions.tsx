'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { approveOrder, markOrderUnavailable, markOrderDelivered, rejectOrderItem } from '@/actions/admin-orders';

interface ActionableItem {
  id: string;
  name: string;
  itemStatus: string;
}

export function OrderActions({
  orderId,
  status,
  items,
}: {
  orderId: string;
  status: string;
  items: ActionableItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<'idle' | 'approve' | 'unavailable' | 'rejectItem'>('idle');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [reason, setReason] = useState('');
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [error, setError] = useState('');

  function reset() {
    setMode('idle');
    setDeliveryDate('');
    setReason('');
    setActiveItemId(null);
    setError('');
  }

  function handleApprove() {
    if (!deliveryDate) {
      setError('Pick a delivery date first.');
      return;
    }
    setError('');
    startTransition(async () => {
      await approveOrder(orderId, deliveryDate);
      reset();
      router.refresh();
    });
  }

  function handleUnavailable() {
    setError('');
    startTransition(async () => {
      await markOrderUnavailable(orderId, reason);
      reset();
      router.refresh();
    });
  }

  function handleDelivered() {
    startTransition(async () => {
      await markOrderDelivered(orderId);
      router.refresh();
    });
  }

  function handleRejectItem() {
    if (!activeItemId) return;
    setError('');
    startTransition(async () => {
      await rejectOrderItem(activeItemId, reason);
      reset();
      router.refresh();
    });
  }

  const pendingItems = items.filter((i) => i.itemStatus === 'pending');

  if (status === 'pending_vendor_check') {
    if (mode === 'approve') {
      return (
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="bg-void-surface border border-void-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-accent"
            />
            <button
              onClick={handleApprove}
              disabled={isPending}
              className="rounded-full bg-accent text-black px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold disabled:opacity-40"
            >
              {isPending ? '…' : 'Confirm'}
            </button>
            <button onClick={reset} className="text-[11px] text-neutral-500 hover:text-white">
              Cancel
            </button>
          </div>
          {error ? <p className="text-[10px] text-red-400">{error}</p> : null}
        </div>
      );
    }

    if (mode === 'unavailable') {
      return (
        <div className="flex flex-col items-end gap-2 w-56">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            rows={2}
            className="w-full bg-void-surface border border-void-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-accent resize-none"
          />
          <div className="flex items-center gap-2">
            <button onClick={reset} className="text-[11px] text-neutral-500 hover:text-white">
              Cancel
            </button>
            <button
              onClick={handleUnavailable}
              disabled={isPending}
              className="rounded-full bg-red-500/90 text-white px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold disabled:opacity-40"
            >
              {isPending ? '…' : 'Confirm'}
            </button>
          </div>
        </div>
      );
    }

    if (mode === 'rejectItem') {
      return (
        <div className="flex flex-col items-end gap-2 w-56">
          <p className="text-[10px] text-neutral-500">
            Rejecting: {items.find((i) => i.id === activeItemId)?.name}
          </p>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            rows={2}
            className="w-full bg-void-surface border border-void-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-accent resize-none"
          />
          <div className="flex items-center gap-2">
            <button onClick={reset} className="text-[11px] text-neutral-500 hover:text-white">
              Cancel
            </button>
            <button
              onClick={handleRejectItem}
              disabled={isPending}
              className="rounded-full bg-red-500/90 text-white px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold disabled:opacity-40"
            >
              {isPending ? '…' : 'Confirm'}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('approve')}
            className="rounded-full border border-accent/40 text-accent px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold hover:bg-accent/10"
          >
            Approve
          </button>
          <button
            onClick={() => setMode('unavailable')}
            className="rounded-full border border-red-500/40 text-red-400 px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold hover:bg-red-500/10"
          >
            Mark Unavailable
          </button>
        </div>
        {pendingItems.length > 1 ? (
          <select
            onChange={(e) => {
              if (e.target.value) {
                setActiveItemId(e.target.value);
                setMode('rejectItem');
              }
            }}
            defaultValue=""
            className="bg-transparent border-none text-[10px] text-neutral-500 hover:text-red-400 outline-none"
          >
            <option value="" disabled>
              Reject single item…
            </option>
            {pendingItems.map((i) => (
              <option key={i.id} value={i.id} className="bg-void-card text-white">
                {i.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>
    );
  }

  if (status === 'approved') {
    return (
      <button
        onClick={handleDelivered}
        disabled={isPending}
        className="rounded-full bg-accent text-black px-3.5 py-1.5 text-[11px] uppercase tracking-wider font-semibold disabled:opacity-40"
      >
        {isPending ? '…' : 'Mark Delivered'}
      </button>
    );
  }

  return <span className="text-[11px] text-neutral-500">No actions</span>;
}
