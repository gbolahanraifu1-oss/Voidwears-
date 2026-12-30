'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { SIZE_OPTIONS } from '@/lib/utils';

export function ShopFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === '') params.delete(key);
    else params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  const sort = searchParams.get('sort') ?? 'new';
  const size = searchParams.get('size') ?? '';
  const inStockOnly = searchParams.get('inStock') === '1';

  return (
    <div className="flex flex-wrap items-center gap-3 mb-8">
      <select
        value={sort}
        onChange={(e) => setParam('sort', e.target.value)}
        className="bg-void-card border border-void-border rounded-full px-4 py-2 text-xs uppercase tracking-wider outline-none"
      >
        <option value="new">Newest</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
      </select>

      <div className="flex items-center gap-1.5">
        {SIZE_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setParam('size', size === s ? null : s)}
            className={`w-9 h-9 rounded-full border text-xs font-semibold transition-colors ${
              size === s ? 'bg-accent/15 border-accent text-accent' : 'border-void-border text-neutral-300 hover:border-neutral-500'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <button
        onClick={() => setParam('inStock', inStockOnly ? null : '1')}
        className={`rounded-full border px-4 py-2 text-xs uppercase tracking-wider transition-colors ${
          inStockOnly ? 'bg-accent/15 border-accent text-accent' : 'border-void-border text-neutral-300 hover:border-neutral-500'
        }`}
      >
        In Stock Only
      </button>
    </div>
  );
}
