import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ProductViewer } from '@/components/ProductViewer';

export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }: { params: { clothesId: string } }) {
  const product = await prisma.product.findUnique({
    where: { clothesId: params.clothesId },
    include: {
      colors: { orderBy: { colorName: 'asc' } },
      sizes: { where: { isAvailable: true }, orderBy: { sizeLabel: 'asc' } },
    },
  });

  if (!product || !product.isActive) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-6 uppercase tracking-wider">
        <Link href="/" className="hover:text-white transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-white transition-colors">
          Shop
        </Link>
        <span>/</span>
        <span className="text-neutral-300">{product.name}</span>
      </nav>

      <ProductViewer
        product={{
          id: product.id,
          clothesId: product.clothesId,
          name: product.name,
          price: product.price,
          details: product.details,
          stockQty: product.stockQty,
          manualOos: product.manualOos,
          hasColors: product.hasColors,
          hasSizes: product.hasSizes,
          defaultFrontUrl: product.defaultFrontUrl,
          defaultBackUrl: product.defaultBackUrl,
          colors: product.colors.map((c) => ({
            id: c.id,
            colorName: c.colorName,
            hexCode: c.hexCode,
            frontImageUrl: c.frontImageUrl,
            backImageUrl: c.backImageUrl,
            stockQty: c.stockQty,
            isAvailable: c.isAvailable,
          })),
          sizes: product.sizes.map((s) => ({ id: s.id, sizeLabel: s.sizeLabel })),
        }}
      />
    </div>
  );
}
