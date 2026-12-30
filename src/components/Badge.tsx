import { type ReactNode } from 'react';

type BadgeTone = 'accent' | 'neutral' | 'danger' | 'warning';

const toneClasses: Record<BadgeTone, string> = {
  accent: 'bg-accent/15 text-accent border-accent/30',
  neutral: 'bg-white/5 text-neutral-300 border-white/10',
  danger: 'bg-red-500/15 text-red-400 border-red-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StockBadge({ stockQty, manualOos }: { stockQty: number; manualOos?: boolean }) {
  const outOfStock = manualOos || stockQty <= 0;
  return (
    <Badge tone={outOfStock ? 'neutral' : 'accent'} className={outOfStock ? 'bg-neutral-700/40 text-neutral-300 border-neutral-600/40' : ''}>
      {outOfStock ? 'Out of Stock' : `${stockQty} In Stock`}
    </Badge>
  );
}
