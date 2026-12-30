'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Pill } from '@/components/Pill';
import { Badge } from '@/components/Badge';
import { formatPrice } from '@/lib/utils';
import { addToCart } from '@/actions/cart';
import { createRestockRequestTicket } from '@/actions/support';

interface ColorData {
  id: string;
  colorName: string;
  hexCode: string;
  frontImageUrl: string | null;
  backImageUrl: string | null;
  stockQty: number;
  isAvailable: boolean;
}

interface SizeData {
  id: string;
  sizeLabel: string;
}

export interface ProductDetailData {
  id: string;
  clothesId: string;
  name: string;
  price: number;
  details: string | null;
  stockQty: number;
  manualOos: boolean;
  hasColors: boolean;
  hasSizes: boolean;
  defaultFrontUrl: string;
  defaultBackUrl: string;
  colors: ColorData[];
  sizes: SizeData[];
}

export function ProductViewer({ product }: { product: ProductDetailData }) {
  const router = useRouter();
  const availableColors = product.colors.filter((c) => c.isAvailable);

  const [selectedColorId, setSelectedColorId] = useState<string | null>(
    product.hasColors && availableColors.length > 0 ? availableColors[0].id : null
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [addedMessage, setAddedMessage] = useState('');
  const [restockRequested, setRestockRequested] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  const selectedColor = useMemo(
    () => product.colors.find((c) => c.id === selectedColorId) ?? null,
    [product.colors, selectedColorId]
  );

  const frontSrc = selectedColor?.frontImageUrl || product.defaultFrontUrl;
  const backSrc = selectedColor?.backImageUrl || product.defaultBackUrl;

  const liveStock = product.hasColors && selectedColor ? selectedColor.stockQty : product.stockQty;
  const outOfStock = product.manualOos || liveStock <= 0;
  const stockPercent = Math.max(4, Math.min(100, (liveStock / 20) * 100));

  const needsSize = product.hasSizes && product.sizes.length > 0;
  const canAddToCart = !outOfStock && (!needsSize || !!selectedSize) && quantity >= 1 && quantity <= liveStock;

  function handleQuantityChange(next: number) {
    const clamped = Math.max(1, Math.min(liveStock || 1, next));
    setQuantity(clamped);
  }

  function handleAddToCart() {
    setError('');
    setAddedMessage('');
    startTransition(async () => {
      try {
        await addToCart({
          productId: product.id,
          colorId: selectedColorId,
          size: selectedSize,
          quantity,
        });
        setAddedMessage('Added to your cart.');
        router.refresh();
      } catch (e: any) {
        setError(e?.message || 'Could not add to cart. Please sign in first.');
      }
    });
  }

  function handleRequestRestock() {
    setError('');
    startTransition(async () => {
      const result = await createRestockRequestTicket(product.clothesId);
      if (result.error) {
        setError(result.error);
      } else {
        setRestockRequested(true);
      }
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
      {/* Viewer */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <Badge tone="neutral">#{product.clothesId}</Badge>
          <Badge tone="accent" className="gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse-glow" />
            Interactive 3D / Photo Viewer
          </Badge>
        </div>

        <div className="flip-scene relative w-full aspect-[3/4] overflow-hidden bg-void-card2 rounded-2xl border border-void-border">
          <div className="absolute top-3 right-3 z-10">
            {outOfStock ? (
              <Badge tone="neutral" className="bg-neutral-700/40 text-neutral-300 border-neutral-600/40">
                Out of Stock
              </Badge>
            ) : (
              <Badge tone="accent">{liveStock} In Stock</Badge>
            )}
          </div>
          <div
            className={`flip-card cursor-pointer ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            aria-label="Toggle front and back view"
          >
            <div className="flip-face">
              <Image src={frontSrc} alt={`${product.name} — front`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" priority />
            </div>
            <div className="flip-face flip-face-back">
              <Image src={backSrc} alt={`${product.name} — back`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={() => setFlipped(false)}
            className={`relative w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-colors ${
              !flipped ? 'border-accent' : 'border-void-border opacity-70 hover:opacity-100'
            }`}
          >
            <Image src={frontSrc} alt="Front thumbnail" fill sizes="80px" className="object-cover" />
            <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] uppercase tracking-wider text-center py-0.5">
              Front
            </span>
          </button>
          <button
            onClick={() => setFlipped(true)}
            className={`relative w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-colors ${
              flipped ? 'border-accent' : 'border-void-border opacity-70 hover:opacity-100'
            }`}
          >
            <Image src={backSrc} alt="Back thumbnail" fill sizes="80px" className="object-cover" />
            <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] uppercase tracking-wider text-center py-0.5">
              Back
            </span>
          </button>
        </div>
      </div>

      {/* Details */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">{product.name}</h1>
        <p className="mt-2 text-xl font-semibold text-accent">{formatPrice(product.price)}</p>

        {product.hasColors && availableColors.length > 0 ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">
              Color{selectedColor ? ` — ${selectedColor.colorName}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {availableColors.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedColorId(c.id);
                    setQuantity(1);
                  }}
                  title={c.colorName}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    selectedColorId === c.id ? 'border-accent scale-110' : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hexCode }}
                />
              ))}
            </div>
          </div>
        ) : null}

        {needsSize ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Size</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <Pill key={s.id} variant="outline" active={selectedSize === s.sizeLabel} onClick={() => setSelectedSize(s.sizeLabel)}>
                  {s.sizeLabel}
                </Pill>
              ))}
            </div>
          </div>
        ) : null}

        {!outOfStock ? (
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-neutral-400 mb-1.5">
              <span className="uppercase tracking-wider">Stock Level</span>
              <span>{liveStock} left</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-void-card2 overflow-hidden">
              <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${stockPercent}%` }} />
            </div>
          </div>
        ) : null}

        {!outOfStock ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Quantity</p>
            <div className="inline-flex items-center rounded-full border border-void-border overflow-hidden">
              <button
                onClick={() => handleQuantityChange(quantity - 1)}
                className="w-10 h-10 flex items-center justify-center text-lg hover:bg-void-card2 transition-colors"
              >
                −
              </button>
              <span className="w-12 text-center text-sm font-semibold">{quantity}</span>
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-10 h-10 flex items-center justify-center text-lg hover:bg-void-card2 transition-colors"
              >
                +
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
        ) : null}
        {addedMessage ? (
          <p className="mt-4 text-xs text-accent bg-accent/10 border border-accent/20 rounded-lg px-3 py-2">{addedMessage}</p>
        ) : null}

        <div className="mt-7">
          {outOfStock ? (
            restockRequested ? (
              <Pill variant="outline" disabled className="w-full sm:w-auto px-8 py-3 text-sm">
                Request Sent — We&apos;ll Notify You
              </Pill>
            ) : (
              <Pill variant="solid" disabled={isPending} onClick={handleRequestRestock} className="w-full sm:w-auto px-8 py-3 text-sm">
                Request This Item
              </Pill>
            )
          ) : (
            <Pill
              variant="solid"
              disabled={!canAddToCart || isPending}
              onClick={handleAddToCart}
              className="w-full sm:w-auto px-8 py-3 text-sm"
            >
              {needsSize && !selectedSize ? 'Select a Size' : isPending ? 'Adding…' : 'Add to Cart'}
            </Pill>
          )}
        </div>

        {product.details ? (
          <div className="mt-10 border-t border-void-border pt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Description</p>
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">{product.details}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
