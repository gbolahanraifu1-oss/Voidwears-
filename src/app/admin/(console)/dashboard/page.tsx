import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const [pendingVendorCheck, pendingRefunds, unreadSupport, oosItems] = await Promise.all([
    prisma.order.count({ where: { status: 'pending_vendor_check' } }),
    prisma.refund.count({ where: { status: { in: ['pending', 'processing'] } } }),
    prisma.supportTicket.count({ where: { adminHasUnread: true } }),
    prisma.product.count({ where: { OR: [{ stockQty: 0 }, { manualOos: true }] } }),
  ]);

  const cards = [
    { label: 'Pending Vendor Checks', value: pendingVendorCheck, href: '/admin/orders?tab=pending_vendor_check' },
    { label: 'Pending Refunds', value: pendingRefunds, href: '/admin/refunds' },
    { label: 'Unread Support', value: unreadSupport, href: '/admin/support' },
    { label: 'Out of Stock Items', value: oosItems, href: '/admin/out-of-stock' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-8">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-void-border bg-void-card p-6 hover:border-neutral-500 transition-colors"
          >
            <p className="text-3xl font-bold">{card.value}</p>
            <p className="text-xs uppercase tracking-wider text-neutral-400 mt-2">{card.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
