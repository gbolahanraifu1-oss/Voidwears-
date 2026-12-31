import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import { Pill } from '@/components/Pill';
import { Badge } from '@/components/Badge';
import { QuickRestockForm } from '@/components/admin/QuickRestockForm';

export const dynamic = 'force-dynamic';

export default async function OutOfStockPage() {
  const products = await prisma.product.findMany({
    where: { OR: [{ stockQty: 0 }, { manualOos: true }] },
    orderBy: { updatedAt: 'desc' },
  });

  const clothesIds = products.map((p) => p.clothesId);
  const restockTickets = await prisma.supportTicket.findMany({
    where: { ticketType: 'restock_request', clothesId: { in: clothesIds } },
  });

  const requestCounts = new Map<string, number>();
  for (const t of restockTickets) {
    if (!t.clothesId) continue;
    requestCounts.set(t.clothesId, (requestCounts.get(t.clothesId) ?? 0) + 1);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Out of Stock</h1>
      <p className="text-sm text-neutral-500 mb-8">
        Products with zero stock or marked manually unavailable, with customer restock-request counts.
      </p>

      {products.length === 0 ? (
        <p className="text-sm text-neutral-500 text-center py-16">Nothing is out of stock right now.</p>
      ) : (
        <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-void-border text-left text-[10px] uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Restock Requests</th>
                  <th className="px-4 py-3 font-medium">Quick Restock</th>
                  <th className="px-4 py-3 font-medium text-right">Edit</th>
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
                        <div>
                          <p className="font-medium truncate max-w-[180px]">{p.name}</p>
                          <p className="text-neutral-500 text-xs">#{p.clothesId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {p.manualOos ? (
                        <Badge tone="warning">Manual OOS</Badge>
                      ) : (
                        <Badge tone="neutral">Zero Stock</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={requestCounts.get(p.clothesId) ? 'accent' : 'neutral'}>
                        {requestCounts.get(p.clothesId) ?? 0} requested
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <QuickRestockForm productId={p.id} stockQty={p.stockQty} manualOos={p.manualOos} />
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
