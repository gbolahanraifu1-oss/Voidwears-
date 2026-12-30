/**
 * Seeds the database with demo data: one admin user and a handful of products
 * (some with colors, some with sizes, with varied stock states so every admin
 * view — Products, Out of Stock, Orders tabs — has something to show).
 *
 * Images use picsum.photos with a stable seed per product/color so front/back
 * photos are deterministic across re-runs instead of randomizing each time.
 *
 * Run with: npm run prisma:seed  (or `npx prisma db seed`)
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function picsum(seed: string, w = 800, h = 1000) {
  return `https://picsum.photos/seed/${seed}/${w}/${h}`;
}

async function main() {
  // ---------- Admin user ----------
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  await prisma.user.upsert({
    where: { email: 'admin@voidwears.com' },
    update: { isAdmin: true, passwordHash: adminPasswordHash },
    create: {
      userTag: 'admin_001',
      name: 'VoidWears Admin',
      email: 'admin@voidwears.com',
      passwordHash: adminPasswordHash,
      phone: '+10000000000',
      whatsapp: '+10000000000',
      location: 'VoidWears HQ',
      houseDetails: null,
      avatarUrl: picsum('voidwears-admin-avatar', 200, 200),
      isAdmin: true,
      isBlocked: false,
    },
  });
  console.log('Seeded admin user: admin@voidwears.com / Admin123!');

  // ---------- Products ----------
  const products = [
    {
      clothesId: 'VW-001',
      name: 'Eclipse Oversized Hoodie',
      price: 6499,
      details: 'Heavyweight fleece hoodie with a dropped shoulder fit and kangaroo pocket.',
      gender: 'male' as const,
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
      gender: 'male' as const,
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
      gender: 'female' as const,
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
      gender: 'male' as const,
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
      gender: 'female' as const,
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
      gender: 'male' as const,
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
      gender: 'female' as const,
      stockQty: 12,
      manualOos: false,
      hasSizes: true,
      sizes: ['S', 'M', 'L'],
      hasColors: false,
      colors: [],
    },
  ];

  for (const p of products) {
    const product = await prisma.product.upsert({
      where: { clothesId: p.clothesId },
      update: {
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
        const existing = existingColors.find((ec) => ec.colorName === c.colorName);
        const seedBase = `${p.clothesId}-${c.colorName.toLowerCase().replace(/\s+/g, '-')}`;
        if (existing) {
          await prisma.productColor.update({
            where: { id: existing.id },
            data: {
              hexCode: c.hexCode,
              stockQty: c.stockQty,
              frontImageUrl: picsum(`${seedBase}-front`),
              backImageUrl: picsum(`${seedBase}-back`),
            },
          });
        } else {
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

    console.log(`Seeded product: ${p.name} (${p.clothesId})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
