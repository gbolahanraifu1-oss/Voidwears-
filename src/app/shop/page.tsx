import { Suspense } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ensureDemoCatalog } from '@/lib/ensure-catalog';
import { ProductCard } from '@/components/ProductCard';
import { ShopFilters } from '@/components/ShopFilters';
import { CategorySwitcher } from '@/components/CategorySwitcher';

export const dynamic = 'force-dynamic';

type ShopProduct = Prisma.ProductGetPayload<{
  include: { colors: true };
}>;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { sort?: string; size?: string; inStock?: string };
}) {
  let products: ShopProduct[] = [];
  try {
    await ensureDemoCatalog();
    products = await prisma.product.findMany({
      where: {
        isActive: true,
        gender: 'male',
        ...(searchParams.size
          ? { sizes: { some: { sizeLabel: searchParams.size, isAvailable: true } } }
          : {}),
      },
      include: { colors: { where: { isAvailable: true } } },
      orderBy:
        searchParams.sort === 'price_asc'
          ? { price: 'asc' }
          : searchParams.sort === 'price_desc'
            ? { price: 'desc' }
            : { createdAt: 'desc' },
    });
  } catch {
    products = [];
  }

  const filtered = searchParams.inStock === '1' ? products.filter((p) => !p.manualOos && p.stockQty > 0) : products;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <h1 className="text-2xl font-bold">Shop</h1>
        <CategorySwitcher />
      </div>

      <Suspense>
        <ShopFilters />
      </Suspense>

      {filtered.length === 0 ? (
        <p className="text-sm text-neutral-500 py-20 text-center">No products match these filters.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                clothesId: p.clothesId,
                name: p.name,
                price: p.price,
                defaultFrontUrl: p.defaultFrontUrl,
                defaultBackUrl: p.defaultBackUrl,
                stockQty: p.stockQty,
                manualOos: p.manualOos,
                hasSizes: p.hasSizes,
                colors: p.colors,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}