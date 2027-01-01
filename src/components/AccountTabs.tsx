'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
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

const NAV = [
  { key: 'profile', label: 'Profile' },
  { key: 'cart', label: 'Cart', href: '/cart' },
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
  const router = useRouter();
  const pathname = usePathname();
  const tab = activeTab && NAV.some((t) => t.key === activeTab) ? activeTab : 'profile';
  const [mobileOpen, setMobileOpen] = useState(false);

  function setTab(key: string) {
    setMobileOpen(false);
    if (key === 'cart') {
      router.push('/cart');
      return;
    }
    router.push(`\( {pathname}?tab= \){key}`);
  }

  function countFor(key: string) {
    if (key === 'cart') return counts.cart;
    if (key === 'pending') return counts.pending;
    if (key === 'approved') return counts.approved;
    if (key === 'rejected') return counts.rejected;
    if (key === 'refunds') return counts.refunds;
    return 0;
  }

  return (
    <div className="flex flex-col md:flex-row gap-6 min-h-[60vh]">
      <div className="md:hidden flex items-center justify-between">
        <h1 className="text-xl font-bold">My Account</h1>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-void-border px-3 py-2 text-xs uppercase tracking-wider text-neutral-300"
        >
          Menu
        </button>
      </div>

      <aside
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } md:flex w-full md:w-56 flex-shrink-0 flex-col rounded-2xl border border-void-border bg-void-surface overflow-hidden`}
      >
        <div className="px-4 py-4 border-b border-void-border flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-full overflow-hidden border border-void-border bg-void-card2">
            <Image
              src={user.avatarUrl || 'https://api.dicebear.com/9.x/adventurer/svg?seed=guest'}
              alt={user.userTag}
              fill
              sizes="40px"
              className="object-cover"
              unoptimized={(user.avatarUrl || '').includes('dicebear')}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-[10px] text-neutral-500 truncate">@{user.userTag}</p>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map((item) => {
            const active = tab === item.key;
            const n = countFor(item.key);
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active ? 'bg-accent/15 text-accent' : 'text-neutral-300 hover:bg-void-card hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {n > 0 ? (
                  <span className="text-[10px] font-bold rounded-full bg-void-card2 border border-void-border px-1.5 py-0.5">
                    {n}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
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