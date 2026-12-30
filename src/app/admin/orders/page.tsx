import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import { Badge } from '@/components/Badge';
import { formatPrice } from '@/lib/utils';
import { OrderActions } from '@/components/admin/OrderActions';

export const dynamic = 'force-dynamic';

const TABS = [
  { key: 'pending_vendor_check', label: 'Pending Review', statuses: ['pending_vendor_check'] },
  { key: 'approved', label: 'Approved', statuses: ['approved'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  { key: 'refunded_partial', label: 'Refunded / Partial', statuses: ['rejected', 'refunded', 'partially_refunded'] },
] as const;

function statusTone(status: string): 'accent' | 'neutral' | 'danger' | 'warning' {
  if (['approved', 'completed'].includes(status)) return 'accent';
  if (['rejected', 'payment_failed'].includes(status)) return 'danger';
  if (['refunded', 'partially_refunded'].includes(status)) return 'warning';
  return 'neutral';
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: { tab?: string } }) {
  const activeTab = TABS.find((t) => t.key === searchParams.tab) ?? TABS[0];

  const orders = await prisma.order.findMany({
    where: { status: { in: activeTab.statuses as any } },
    include: {
      user: true,
      items: { include: { product: true, color: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  // Counts for every tab's badge, independent of which tab is currently open.
  const counts = await Promise.all(
    TABS.map((t) => prisma.order.count({ where: { status: { in: t.statuses as any } } }))
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Orders</h1>
      <p className="text-sm text-neutral-500 mb-8">Review vendor-stock checks, approve, and track delivery.</p>

      <div className="flex flex-wrap gap-2 mb-8 border-b border-void-border pb-4">
        {TABS.map((t, idx) => (
          <Link
            key={t.key}
            href={`/admin/orders?tab=${t.key}`}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              activeTab.key === t.key
                ? 'bg-accent/15 border border-accent/30 text-accent'
                : 'border border-void-border text-neutral-400 hover:text-white'
            }`}
          >
            {t.label} <span className="opacity-60">({counts[idx]})</span>
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-neutral-500 text-center py-16">No orders in this tab.</p>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-void-border bg-void-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-sm font-semibold">#{order.purchaseId}</p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">{new Date(order.createdAt).toLocaleString()}</p>
                  <div className="mt-2 text-xs text-neutral-300">
                    <p className="font-medium">{order.user.name}</p>
                    <p className="text-neutral-500">{order.user.email}</p>
                    <p className="text-neutral-500">
                      {order.phone} · WhatsApp {order.whatsapp}
                    </p>
                    <p className="text-neutral-500">
                      {order.deliveryLocation}
                      {order.houseDetails ? ` — ${order.houseDetails}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge tone={statusTone(order.status)}>{order.status.replace(/_/g, ' ')}</Badge>
                  {order.deliveryDate ? (
                    <span className="text-[11px] text-neutral-400">
                      Delivery: <span className="text-white font-medium">{new Date(order.deliveryDate).toLocaleDateString()}</span>
                    </span>
                  ) : null}
                  <OrderActions
                    orderId={order.id}
                    status={order.status}
                    items={order.items.map((i) => ({ id: i.id, name: i.product.name, itemStatus: i.itemStatus }))}
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-void-border pt-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="relative w-11 h-[52px] rounded-lg overflow-hidden bg-void-card2 flex-shrink-0">
                      <Image
                        src={item.color?.frontImageUrl || item.product.defaultFrontUrl}
                        alt={item.product.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{item.product.name}</p>
                      <p className="text-[10px] text-neutral-500">
                        #{item.product.clothesId}
                        {item.color ? ` · ${item.color.colorName}` : ''}
                        {item.size ? ` · Size ${item.size}` : ''} · Qty {item.quantity}
                      </p>
                    </div>
                    <Badge
                      tone={item.itemStatus === 'approved' ? 'accent' : item.itemStatus === 'rejected' ? 'danger' : 'neutral'}
                    >
                      {item.itemStatus}
                    </Badge>
                    <p className="text-xs font-semibold flex-shrink-0 w-20 text-right">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-void-border mt-4 pt-3 flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-neutral-400">Total Paid</span>
                <span className="text-sm font-bold">{formatPrice(order.totalPaid)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
