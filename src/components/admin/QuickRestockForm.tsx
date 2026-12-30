'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateStock } from '@/actions/admin-catalog';

export function QuickRestockForm({
  productId,
  stockQty,
  manualOos,
}: {
  productId: string;
  stockQty: number;
  manualOos: boolean;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(String(stockQty || ''));
  const [isPending, startTransition] = useTransition();

  function handleRestock() {
    const n = Number(qty);
    if (isNaN(n) || n < 0) return;
    startTransition(async () => {
      // Restocking also clears a manual out-of-stock flag — entering a quantity here
      // means the admin wants the item buyable again.
      await updateStock(productId, n, manualOos && n === 0 ? true : false);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={0}
        value={qty}
        onChange={(e) => setQty(e.target.value)}
        placeholder="Qty"
        className="w-20 bg-void-surface border border-void-border rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-accent"
      />
      <button
        onClick={handleRestock}
        disabled={isPending}
        className="rounded-full border border-void-border px-3 py-1.5 text-[11px] uppercase tracking-wider text-neutral-200 hover:border-accent disabled:opacity-40"
      >
        {isPending ? '…' : 'Restock'}
      </button>
    </div>
  );
}
