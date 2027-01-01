'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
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
  const availableColors = useMemo(
    () => product.colors.filter((c) => c.isAvailable),
    [product.colors]
  );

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

  useEffect(() => {
    if (liveStock > 0 && quantity > liveStock) {
      setQuantity(liveStock);
    } else if (quantity < 1) {
      setQuantity(1);
    }
  }, [liveStock, quantity]);

  const needsSize = product.hasSizes && product.sizes.length > 0;
  const canAddToCart =
    !outOfStock && (!needsSize || !!selectedSize) && quantity >= 1 && quantity <= liveStock;

  function clearFeedback() {
    if (error) setError('');
    if (addedMessage) setAddedMessage('');
  }

  function handleQuantityChange(next: number) {
    if (liveStock <= 0) return;
    clearFeedback();
    setQuantity(Math.max(1, Math.min(liveStock, next)));
  }

  function handleAddToCart() {
    setError('');
    setAddedMessage('');
    startTransition(async () => {
      const result = await addToCart({
        productId: product.id,
        colorId: selectedColorId,
        size: selectedSize,
        quantity,
      });

      const actionError =
        result && typeof result === 'object' && 'error' in result
          ? (result as { error?: unknown }).error
          : undefined;

      if (actionError === 'AUTH_REQUIRED') {
        router.push('/auth');
        return;
      }
      if (actionError) {
        setError(String(actionError));
        return;
      }

      setAddedMessage('Added to your cart.');
      router.refresh();
    });
  }

  function handleRequestRestock() {
    setError('');
    startTransition(async () => {
      const result = await createRestockRequestTicket(product.clothesId);
      if (result?.error) {
        setError(result.error);
      } else {
        setRestockRequested(true);
      }
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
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
              <Badge
                tone="neutral"
                className="bg-neutral-700/40 text-neutral-300 border-neutral-600/40"
              >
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
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            aria-label="Toggle front and back view"
          >
            <div className="flip-face">
              <Image
                src={frontSrc}
                alt={`${product.name} — front`}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </div>
            <div className="flip-face flip-face-back">
              <Image
                src={backSrc}
                alt={`${product.name} — back`}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={() => setFlipped(false)}
            className={`relative w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-colors ${
              !flipped ? 'border-accent' : 'border-void-border opacity-70 hover:opacity-100'
            }`}
          >
            <Image src={frontSrc} alt="Front thumb" fill sizes="80px" className="object-cover" />
            <span className="absolute bottom-1 left-0 right-0 text-center text-[9px] uppercase tracking-wider bg-black/50 py-0.5">
              Front
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className={`relative w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-colors ${
              flipped ? 'border-accent' : 'border-void-border opacity-70 hover:opacity-100'
            }`}
          >
            <Image src={backSrc} alt="Back thumb" fill sizes="80px" className="object-cover" />
            <span className="absolute bottom-1 left-0 right-0 text-center text-[9px] uppercase tracking-wider bg-black/50 py-0.5">
              Back
            </span>
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">{product.name}</h1>
        <p className="text-xl text-accent font-semibold mt-2">{formatPrice(product.price)}</p>

        {product.hasColors && availableColors.length > 0 ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">
              Color — {selectedColor?.colorName ?? ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {availableColors.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => {
                    clearFeedback();
                    setSelectedColorId(c.id);
                  }}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    selectedColorId === c.id ? 'border-accent scale-110' : 'border-void-border'
                  }`}
                  style={{ backgroundColor: c.hexCode }}
                  title={c.colorName}
                  aria-label={c.colorName}
                />
              ))}
            </div>
          </div>
        ) : null}

        {product.hasSizes && product.sizes.length > 0 ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Size</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => {
                    clearFeedback();
                    setSelectedSize(s.sizeLabel);
                  }}
                  className={`min-w-[2.75rem] h-10 px-3 rounded-full border text-sm font-medium transition-colors ${
                    selectedSize === s.sizeLabel
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-void-border text-neutral-300 hover:border-neutral-500'
                  }`}
                >
                  {s.sizeLabel}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {!outOfStock ? (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs uppercase tracking-wider text-neutral-400">Stock Level</p>
              <p className="text-xs text-neutral-400">{liveStock} left</p>
            </div>
            <div className="h-1.5 rounded-full bg-void-card2 overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all"
                style={{ width: `${stockPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {!outOfStock ? (
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Quantity</p>
            <div className="inline-flex items-center rounded-full border border-void-border overflow-hidden">
              <button
                type="button"
                onClick={() => handleQuantityChange(quantity - 1)}
                className="w-10 h-10 flex items-center justify-center text-lg hover:bg-void-card2 transition-colors"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-12 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-10 h-10 flex items-center justify-center text-lg hover:bg-void-card2 transition-colors"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        ) : null}
        {addedMessage ? (
          <p className="mt-4 text-xs text-accent bg-accent/10 border border-accent/20 rounded-lg px-3 py-2">
            {addedMessage}
          </p>
        ) : null}

        <div className="mt-7">
          {outOfStock ? (
            restockRequested ? (
              <Pill variant="outline" disabled className="w-full sm:w-auto px-8 py-3 text-sm">
                Request Sent — We&apos;ll Notify You
              </Pill>
            ) : (
              <Pill
                variant="solid"
                disabled={isPending}
                onClick={handleRequestRestock}
                className="w-full sm:w-auto px-8 py-3 text-sm"
              >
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
              {needsSize && !selectedSize
                ? 'Select a Size'
                : isPending
                  ? 'Adding…'
                  : 'Add to Cart'}
            </Pill>
          )}
        </div>

        {product.details ? (
          <div className="mt-10 border-t border-void-border pt-6">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Description</p>
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
              {product.details}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
