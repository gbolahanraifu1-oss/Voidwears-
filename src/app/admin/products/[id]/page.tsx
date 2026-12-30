import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ProductForm } from '@/components/admin/ProductForm';
import { ProductColorsEditor } from '@/components/admin/ProductColorsEditor';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { colors: true, sizes: true },
  });

  if (!product) notFound();

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/products" className="text-xs text-neutral-500 hover:text-white">
          ← Products
        </Link>
      </div>
      <h1 className="text-2xl font-bold mb-8">Edit Product</h1>
      <ProductForm
        product={{
          id: product.id,
          clothesId: product.clothesId,
          name: product.name,
          price: product.price,
          details: product.details,
          gender: product.gender,
          stockQty: product.stockQty,
          manualOos: product.manualOos,
          isActive: product.isActive,
          hasColors: product.hasColors,
          hasSizes: product.hasSizes,
          defaultFrontUrl: product.defaultFrontUrl,
          defaultBackUrl: product.defaultBackUrl,
          sizes: product.sizes.map((s) => ({ sizeLabel: s.sizeLabel, isAvailable: s.isAvailable })),
        }}
      />

      <div className="max-w-2xl mt-12 pt-8 border-t border-void-border">
        <h2 className="text-lg font-bold mb-4">Color Variants</h2>
        <ProductColorsEditor
          productId={product.id}
          colors={product.colors.map((c) => ({
            id: c.id,
            colorName: c.colorName,
            hexCode: c.hexCode,
            frontImageUrl: c.frontImageUrl,
            backImageUrl: c.backImageUrl,
            stockQty: c.stockQty,
            isAvailable: c.isAvailable,
          }))}
        />
      </div>
    </div>
  );
}
