'use client';

import Link from 'next/link';
import Image from 'next/image';
import { formatPrice } from '@/lib/utils';
import { Badge } from '@/components/Badge';
import { ProfileForm } from '@/components/ProfileForm';

interface OrderItemData {
  id: string;
  clothesId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  size: string | null;
  colorName: string | null;
  itemStatus: string;
  imageUrl: string;
}

interface OrderData {
  id: string;
  purchaseId: string;
  status: string;
  totalPaid: number;
  deliveryLocation: string;
  deliveryDate: string | null;
  createdAt: string;
  items: OrderItemData[];
}

interface RefundData {
  id: string;
  actualPaymentMade: number;
  refundAmountDue: number;
  reason: string | null;
  status: string;
  createdAt: string;
}

interface UserData {
  userTag: string;
  name: string;
  email: string;
  avatarUrl: string;
  phone: string;
  whatsapp: string;
  location: string;
  houseDetails: string | null;
}

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'history', label: 'History' },
  { key: 'refunds', label: 'Refunds' },
] as const;

export function AccountTabs({
  activeTab,
  user,
  counts,
  pendingOrders,
  approvedOrders,
  rejectedOrders,
  historyOrders,
  refunds,
}: {
  activeTab?: string;
  user: UserData;
  counts: { cart: number; pending: number; approved: number; rejected: number; refunds: number };
  pendingOrders: OrderData[];
  approvedOrders: OrderData[];
  rejectedOrders: OrderData[];
  historyOrders: OrderData[];
  refunds: RefundData[];
}) {
  const tab = activeTab && TABS.some((t) => t.key === activeTab) ? activeTab : 'profile';

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Account</h1>

      {/* Simple horizontal tabs — real links, no 404 */}
      <div className="flex flex-wrap gap-2 mb-8 border-b border-void-border pb-4">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/account?tab=${t.key}`}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              tab === t.key
                ? 'bg-accent/15 border border-accent/30 text-accent'
                : 'text-neutral-400 hover:text-white border border-transparent'
            }`}
          >
            {t.label}
            {t.key === 'pending' && counts.pending > 0 ? ` (${counts.pending})` : ''}
            {t.key === 'approved' && counts.approved > 0 ? ` (${counts.approved})` : ''}
            {t.key === 'rejected' && counts.rejected > 0 ? ` (${counts.rejected})` : ''}
            {t.key === 'refunds' && counts.refunds > 0 ? ` (${counts.refunds})` : ''}
          </Link>
        ))}
        <Link
          href="/cart"
          className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white border border-transparent"
        >
          Cart{counts.cart > 0 ? ` (${counts.cart})` : ''}
        </Link>
      </div>

      {tab === 'profile' && <ProfileForm user={user} />}
      {tab === 'pending' && (
        <OrderList orders={pendingOrders} empty="No pending purchases right now." showDeliveryDate={false} />
      )}
      {tab === 'approved' && (
        <OrderList orders={approvedOrders} empty="No approved orders yet." showDeliveryDate />
      )}
      {tab === 'rejected' && (
        <OrderList orders={rejectedOrders} empty="Nothing rejected — good news!" showDeliveryDate={false} />
      )}
      {tab === 'history' && (
        <OrderList orders={historyOrders} empty="No completed purchases yet." showDeliveryDate={false} />
      )}
      {tab === 'refunds' && <RefundList refunds={refunds} />}
    </div>
  );
}

function statusTone(status: string): 'accent' | 'neutral' | 'danger' | 'warning' {
  if (['approved', 'completed'].includes(status)) return 'accent';
  if (['rejected', 'payment_failed'].includes(status)) return 'danger';
  if (['refunded', 'partially_refunded'].includes(status)) return 'warning';
  return 'neutral';
}

function OrderList({
  orders,
  empty,
  showDeliveryDate,
}: {
  orders: OrderData[];
  empty: string;
  showDeliveryDate: boolean;
}) {
  if (orders.length === 0) {
    return <p className="text-sm text-neutral-500 text-center py-16">{empty}</p>;
  }

  return (
    <div className="space-y-5">
      {orders.map((order) => (
        <div key={order.id} className="rounded-2xl border border-void-border bg-void-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-sm font-semibold">#{order.purchaseId}</p>
              <p className="text-[11px] text-neutral-500">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-3">
              {showDeliveryDate && order.deliveryDate ? (
                <span className="text-[11px] text-neutral-400">
                  Delivery:{' '}
                  <span className="text-white font-medium">
                    {new Date(order.deliveryDate).toLocaleDateString()}
                  </span>
                </span>
              ) : null}
              <Badge tone={statusTone(order.status)}>{order.status.replace(/_/g, ' ')}</Badge>
            </div>
          </div>

          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="relative w-12 h-14 rounded-lg overflow-hidden bg-void-card2 flex-shrink-0">
                  <Image src={item.imageUrl} alt={item.name} fill sizes="48px" className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{item.name}</p>
                  <p className="text-[10px] text-neutral-500">
                    #{item.clothesId}
                    {item.colorName ? ` · ${item.colorName}` : ''}
                    {item.size ? ` · Size ${item.size}` : ''} · Qty {item.quantity}
                  </p>
                </div>
                <p className="text-xs font-semibold flex-shrink-0">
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
  );
}

function RefundList({ refunds }: { refunds: RefundData[] }) {
  if (refunds.length === 0) {
    return <p className="text-sm text-neutral-500 text-center py-16">No refunds on file.</p>;
  }

  return (
    <div className="space-y-4">
      {refunds.map((r) => (
        <div key={r.id} className="rounded-2xl border border-void-border bg-void-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] text-neutral-500">{new Date(r.createdAt).toLocaleDateString()}</p>
            <Badge
              tone={r.status === 'refunded' ? 'accent' : r.status === 'processing' ? 'warning' : 'neutral'}
            >
              {r.status}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">Actual Payment Made</p>
              <p className="text-sm font-semibold mt-0.5">{formatPrice(r.actualPaymentMade)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">Refund Amount Due</p>
              <p className="text-sm font-semibold mt-0.5 text-accent">{formatPrice(r.refundAmountDue)}</p>
            </div>
          </div>
          {r.reason ? <p className="text-xs text-neutral-400">{r.reason}</p> : null}
        </div>
      ))}
    </div>
  );
}