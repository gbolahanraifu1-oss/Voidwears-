import type { Gender } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type DemoColor = { colorName: string; hexCode: string; stockQty: number };
type DemoProduct = {
  clothesId: string;
  name: string;
  price: number;
  details: string;
  gender: Gender;
  stockQty: number;
  manualOos: boolean;
  hasSizes: boolean;
  sizes: string[];
  hasColors: boolean;
  colors: DemoColor[];
};

function picsum(seed: string, w = 800, h = 1000) {
  return `https://picsum.photos/seed/\( {seed}/ \){w}/${h}`;
}

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    clothesId: 'VW-001',
    name: 'Eclipse Oversized Hoodie',
    price: 6499,
    details: 'Heavyweight fleece hoodie with a dropped shoulder fit and kangaroo pocket.',
    gender: 'male',
    stockQty: 24,
    manualOos: false,
    hasSizes: true,
    sizes: ['S', 'M', 'L', 'XL'],
    hasColors: true,
    colors: [
      { colorName: 'Jet Black', hexCode: '#111111', stockQty: 14 },
      { colorName: 'Ash Grey', hexCode: '#9a9a9a', stockQty: 10 },
    ],
  },
  {
    clothesId: 'VW-002',
    name: 'Nebula Cargo Pants',
    price: 7299,
    details: 'Tapered cargo pants in ripstop cotton with utility pockets.',
    gender: 'male',
    stockQty: 18,
    manualOos: false,
    hasSizes: true,
    sizes: ['S', 'M', 'L'],
    hasColors: false,
    colors: [],
  },
  {
    clothesId: 'VW-003',
    name: 'Static Cropped Tee',
    price: 2999,
    details: 'Boxy cropped tee in brushed cotton jersey.',
    gender: 'female',
    stockQty: 30,
    manualOos: false,
    hasSizes: true,
    sizes: ['S', 'M', 'L'],
    hasColors: true,
    colors: [
      { colorName: 'White', hexCode: '#f5f5f5', stockQty: 16 },
      { colorName: 'Lilac', hexCode: '#b9a7e6', stockQty: 14 },
    ],
  },
  {
    clothesId: 'VW-004',
    name: 'Voidwalker Bomber Jacket',
    price: 12999,
    details: 'Water-resistant shell bomber with ribbed cuffs and collar.',
    gender: 'male',
    stockQty: 0,
    manualOos: false,
    hasSizes: true,
    sizes: ['M', 'L', 'XL'],
    hasColors: false,
    colors: [],
  },
  {
    clothesId: 'VW-005',
    name: 'Glitch Pleated Skirt',
    price: 5499,
    details: 'Pleated midi skirt with an abstract glitch-print panel.',
    gender: 'female',
    stockQty: 9,
    manualOos: true,
    hasSizes: true,
    sizes: ['S', 'M'],
    hasColors: false,
    colors: [],
  },
  {
    clothesId: 'VW-006',
    name: 'Phantom Track Jacket',
    price: 8499,
    details: 'Full-zip track jacket in a matte tricot fabric.',
    gender: 'male',
    stockQty: 20,
    manualOos: false,
    hasSizes: false,
    sizes: [],
    hasColors: true,
    colors: [
      { colorName: 'Black', hexCode: '#000000', stockQty: 12 },
      { colorName: 'Blood Orange', hexCode: '#d9480f', stockQty: 8 },
    ],
  },
  {
    clothesId: 'VW-007',
    name: 'Aether Satin Slip Dress',
    price: 7999,
    details: 'Bias-cut satin slip dress with adjustable straps.',
    gender: 'female',
    stockQty: 12,
    manualOos: false,
    hasSizes: true,
    sizes: ['S', 'M', 'L'],
    hasColors: false,
    colors: [],
  },
];

async function seedIfEmpty() {
  const count = await prisma.product.count();
  if (count > 0) return;

  for (const p of DEMO_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { clothesId: p.clothesId },
      update: {},
      create: {
        clothesId: p.clothesId,
        name: p.name,
        price: p.price,
        details: p.details,
        gender: p.gender,
        stockQty: p.stockQty,
        manualOos: p.manualOos,
        hasColors: p.hasColors,
        hasSizes: p.hasSizes,
        defaultFrontUrl: picsum(`${p.clothesId}-front`),
        defaultBackUrl: picsum(`${p.clothesId}-back`),
        isActive: true,
      },
    });

    if (p.hasSizes) {
      for (const sizeLabel of ['S', 'M', 'L', 'XL']) {
        await prisma.productSize.upsert({
          where: { productId_sizeLabel: { productId: product.id, sizeLabel } },
          update: { isAvailable: p.sizes.includes(sizeLabel) },
          create: { productId: product.id, sizeLabel, isAvailable: p.sizes.includes(sizeLabel) },
        });
      }
    }

    if (p.hasColors) {
      const existingColors = await prisma.productColor.findMany({ where: { productId: product.id } });
      for (const c of p.colors) {
        if (existingColors.some((ec) => ec.colorName === c.colorName)) continue;
        const seedBase = `\( {p.clothesId}- \){c.colorName.toLowerCase().replace(/\s+/g, '-')}`;
        await prisma.productColor.create({
          data: {
            productId: product.id,
            colorName: c.colorName,
            hexCode: c.hexCode,
            stockQty: c.stockQty,
            frontImageUrl: picsum(`${seedBase}-front`),
            backImageUrl: picsum(`${seedBase}-back`),
          },
        });
      }
    }
  }
}

let pending: Promise<void> | null = null;

/** Fills the live database with the sample drops when it is empty. No CLI. */
export function ensureDemoCatalog(): Promise<void> {
  if (!pending) {
    pending = seedIfEmpty().catch((err) => {
      pending = null;
      throw err;
    });
  }
  return pending;
}