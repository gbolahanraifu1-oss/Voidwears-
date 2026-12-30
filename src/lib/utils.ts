/** Format an integer amount (stored in minor units, e.g. cents) as a currency string. */
export function formatPrice(amountMinorUnits: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amountMinorUnits / 100);
}

/** Deterministic DiceBear avatar URL built from a stable seed (e.g. user id). No API key needed. */
export function dicebearAvatarUrl(seed: string) {
  return `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(seed)}&backgroundType=gradientLinear`;
}

/** Generates a short, friendly human-facing id with a prefix, e.g. CL-4089 or PO-18233. */
export function generateHumanId(prefix: string) {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${n}${Math.floor(Math.random() * 10)}`;
}

export function slugifyTag(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || 'user'}_${suffix}`;
}

export const SIZE_OPTIONS = ['S', 'M', 'L', 'XL'] as const;
