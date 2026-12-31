import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import { Pill } from '@/components/Pill';
import { Badge, StockBadge } from '@/components/Badge';
import { formatPrice } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: 'desc' },
    include: { colors: true, sizes: true },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/admin/products/new">
          <Pill variant="solid">+ New Product</Pill>
        </Link>
      </div>

      {products.length === 0 ? (
        <p className="text-sm text-neutral-500 text-center py-16">No products yet — create your first one.</p>
      ) : (
        <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-void-border text-left text-[10px] uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Clothes ID</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Gender</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Variants</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-void-border last:border-0 hover:bg-void-card2/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative w-9 h-11 rounded-lg overflow-hidden bg-void-card2 flex-shrink-0">
                          <Image src={p.defaultFrontUrl} alt={p.name} fill sizes="36px" className="object-cover" />
                        </div>
                        <span className="font-medium truncate max-w-[180px]">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-neutral-400">#{p.clothesId}</td>
                    <td className="px-4 py-3">{formatPrice(p.price)}</td>
                    <td className="px-4 py-3 capitalize text-neutral-400">{p.gender}</td>
                    <td className="px-4 py-3">
                      <StockBadge stockQty={p.stockQty} manualOos={p.manualOos} />
                    </td>
                    <td className="px-4 py-3 text-neutral-400">
                      {p.hasColors ? `${p.colors.length} colors` : '—'}
                      {p.hasSizes ? ` · ${p.sizes.filter((s) => s.isAvailable).length} sizes` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.isActive ? 'accent' : 'neutral'}>{p.isActive ? 'Active' : 'Hidden'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/products/${p.id}`}>
                        <Pill variant="outline" className="py-1.5 px-3.5">
                          Edit
                        </Pill>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
