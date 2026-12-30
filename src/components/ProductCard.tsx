'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { FlipImage } from '@/components/FlipImage';
import { Badge, StockBadge } from '@/components/Badge';
import { Pill } from '@/components/Pill';
import { formatPrice } from '@/lib/utils';
import { addToCart } from '@/actions/cart';

export interface ProductCardData {
  id: string;
  clothesId: string;
  name: string;
  price: number;
  defaultFrontUrl: string;
  defaultBackUrl: string;
  stockQty: number;
  manualOos: boolean;
  hasSizes: boolean;
  colors: { id: string; colorName: string; hexCode: string }[];
}

export function ProductCard({ product, className = '' }: { product: ProductCardData; className?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  const outOfStock = product.manualOos || product.stockQty <= 0;

  function handleAddToCart() {
    if (outOfStock) return;

    if (product.hasSizes) {
      router.push(`/product/${product.clothesId}`);
      return;
    }

    startTransition(async () => {
      await addToCart({
        productId: product.id,
        colorId: product.colors[0]?.id ?? null,
        size: null,
        quantity: 1,
      });
      setAdded(true);
      router.refresh();
      setTimeout(() => setAdded(false), 1500);
    });
  }

  return (
    <div className={`rounded-2xl border border-void-border bg-void-card p-3 animate-in ${className}`}>
      <FlipImage
        frontSrc={product.defaultFrontUrl}
        backSrc={product.defaultBackUrl}
        alt={product.name}
        overlayTopLeft={<Badge tone="neutral">#{product.clothesId}</Badge>}
        overlayTopRight={<StockBadge stockQty={product.stockQty} manualOos={product.manualOos} />}
      />

      <div className="mt-3 space-y-2">
        <p className="text-sm font-medium truncate">{product.name}</p>
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">{formatPrice(product.price)}</span>
          {product.colors.length > 0 ? (
            <div className="flex items-center gap-1">
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c.id}
                  title={c.colorName}
                  className="w-3.5 h-3.5 rounded-full border border-white/20"
                  style={{ backgroundColor: c.hexCode }}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link href={`/product/${product.clothesId}`} className="w-full">
            <Pill variant="outline" className="w-full">
              View
            </Pill>
          </Link>
          <Pill
            variant="solid"
            className="w-full"
            disabled={outOfStock || isPending}
            onClick={handleAddToCart}
          >
            {outOfStock ? 'Sold Out' : added ? 'Added' : 'Add to Cart'}
          </Pill>
        </div>
      </div>
    </div>
  );
}
