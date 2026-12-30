'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { formatPrice } from '@/lib/utils';
import { updateCartItemQuantity, removeCartItem } from '@/actions/cart';

export interface CartRowData {
  id: string;
  quantity: number;
  size: string | null;
  colorName: string | null;
  colorHex: string | null;
  liveStock: number;
  product: {
    name: string;
    clothesId: string;
    price: number;
    imageUrl: string;
  };
}

export function CartRow({ item }: { item: CartRowData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function setQuantity(next: number) {
    const clamped = Math.max(0, Math.min(item.liveStock || 99, next));
    startTransition(async () => {
      await updateCartItemQuantity(item.id, clamped);
      router.refresh();
    });
  }

  function handleRemove() {
    startTransition(async () => {
      await removeCartItem(item.id);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-void-border bg-void-card p-4">
      <div className="relative w-20 h-24 rounded-lg overflow-hidden bg-void-card2 flex-shrink-0">
        <Image src={item.product.imageUrl} alt={item.product.name} fill sizes="80px" className="object-cover" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{item.product.name}</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">#{item.product.clothesId}</p>
        <div className="flex items-center gap-2 mt-1.5 text-[11px] text-neutral-400">
          {item.colorName ? (
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: item.colorHex ?? undefined }} />
              {item.colorName}
            </span>
          ) : null}
          {item.size ? <span>Size {item.size}</span> : null}
        </div>
        <p className="text-sm font-semibold mt-1.5">{formatPrice(item.product.price)}</p>
      </div>

      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <div className="inline-flex items-center rounded-full border border-void-border overflow-hidden">
          <button
            disabled={isPending}
            onClick={() => setQuantity(item.quantity - 1)}
            className="w-8 h-8 flex items-center justify-center text-sm hover:bg-void-card2 transition-colors disabled:opacity-40"
          >
            −
          </button>
          <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
          <button
            disabled={isPending || item.quantity >= item.liveStock}
            onClick={() => setQuantity(item.quantity + 1)}
            className="w-8 h-8 flex items-center justify-center text-sm hover:bg-void-card2 transition-colors disabled:opacity-40"
          >
            +
          </button>
        </div>
        <button
          disabled={isPending}
          onClick={handleRemove}
          className="text-[11px] text-red-400 hover:text-red-300 uppercase tracking-wider transition-colors"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
