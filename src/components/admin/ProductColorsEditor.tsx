'use client';

import { useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import { Pill } from '@/components/Pill';
import { addProductColor, deleteProductColor } from '@/actions/admin-catalog';

interface ColorRow {
  id: string;
  colorName: string;
  hexCode: string;
  frontImageUrl: string | null;
  backImageUrl: string | null;
  stockQty: number;
  isAvailable: boolean;
}

export function ProductColorsEditor({ productId, colors }: { productId: string; colors: ColorRow[] }) {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function handleAdd(formData: FormData) {
    setError('');
    formData.set('productId', productId);
    startTransition(async () => {
      const result = await addProductColor(formData);
      if (result.error) {
        setError(result.error);
      } else {
        formRef.current?.reset();
      }
    });
  }

  function handleDelete(colorId: string) {
    if (!confirm('Remove this color variant?')) return;
    startTransition(async () => {
      await deleteProductColor(colorId);
    });
  }

  return (
    <div className="space-y-6">
      {colors.length > 0 ? (
        <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-void-border text-left text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-4 py-3 font-medium">Color</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {colors.map((c) => (
                <tr key={c.id} className="border-b border-void-border last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-5 h-5 rounded-full border border-white/20 flex-shrink-0"
                        style={{ backgroundColor: c.hexCode }}
                      />
                      {c.frontImageUrl ? (
                        <div className="relative w-8 h-10 rounded overflow-hidden bg-void-card2 flex-shrink-0">
                          <Image src={c.frontImageUrl} alt={c.colorName} fill sizes="32px" className="object-cover" />
                        </div>
                      ) : null}
                      <span>{c.colorName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-neutral-400">{c.stockQty}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(c.id)}
                      disabled={isPending}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs text-neutral-500">No color variants yet.</p>
      )}

      <form ref={formRef} action={handleAdd} className="rounded-2xl border border-void-border bg-void-card p-5 space-y-4">
        <p className="text-xs uppercase tracking-wider text-neutral-500">Add Color Variant</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">Color Name</label>
            <input
              name="colorName"
              required
              className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">Hex Code</label>
            <input
              name="hexCode"
              type="color"
              defaultValue="#000000"
              className="w-full h-[42px] bg-void-surface border border-void-border rounded-lg px-2"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">Stock Qty</label>
            <input
              name="stockQty"
              type="number"
              defaultValue={0}
              className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">Front Image (optional)</label>
            <input
              type="file"
              name="frontImage"
              accept="image/*"
              className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-void-card2 file:px-3 file:py-2 file:text-xs file:text-neutral-200"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">Back Image (optional)</label>
            <input
              type="file"
              name="backImage"
              accept="image/*"
              className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-void-card2 file:px-3 file:py-2 file:text-xs file:text-neutral-200"
            />
          </div>
        </div>
        {error ? <p className="text-xs text-red-400">{error}</p> : null}
        <Pill variant="solid" type="submit" disabled={isPending}>
          {isPending ? 'Adding…' : 'Add Color'}
        </Pill>
      </form>
    </div>
  );
}
