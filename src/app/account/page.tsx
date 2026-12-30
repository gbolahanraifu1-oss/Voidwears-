import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { getCartCount } from '@/actions/cart';
import { AccountTabs } from '@/components/AccountTabs';

export const dynamic = 'force-dynamic';

const PENDING_STATUSES = ['awaiting_payment', 'payment_failed', 'pending_vendor_check'] as const;
const PAST_STATUSES = ['completed', 'refunded', 'partially_refunded'] as const;

export default async function AccountPage({ searchParams }: { searchParams: { tab?: string } }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth');
  }

  const [user, orders, refunds, cartCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.order.findMany({
      where: { userId: session.user.id },
      include: { items: { include: { product: true, color: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.refund.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    }),
    getCartCount(),
  ]);

  if (!user) redirect('/auth');

  const pendingOrders = orders.filter((o) => (PENDING_STATUSES as readonly string[]).includes(o.status));
  const approvedOrders = orders.filter((o) => o.status === 'approved');
  const rejectedOrders = orders.filter((o) => o.status === 'rejected');
  const historyOrders = orders.filter((o) => (PAST_STATUSES as readonly string[]).includes(o.status));

  const serialize = (list: typeof orders) =>
    list.map((o) => ({
      id: o.id,
      purchaseId: o.purchaseId,
      status: o.status,
      totalPaid: o.totalPaid,
      deliveryLocation: o.deliveryLocation,
      deliveryDate: o.deliveryDate ? o.deliveryDate.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
      items: o.items.map((it) => ({
        id: it.id,
        clothesId: it.product.clothesId,
        name: it.product.name,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        size: it.size,
        colorName: it.color?.colorName ?? null,
        itemStatus: it.itemStatus,
        imageUrl: it.color?.frontImageUrl || it.product.defaultFrontUrl,
      })),
    }));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold mb-8">My Account</h1>

      <AccountTabs
        activeTab={searchParams.tab}
        user={{
          userTag: user.userTag,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
          phone: user.phone,
          whatsapp: user.whatsapp,
          location: user.location,
          houseDetails: user.houseDetails,
        }}
        counts={{
          cart: cartCount,
          pending: pendingOrders.length,
          approved: approvedOrders.length,
          rejected: rejectedOrders.length,
          refunds: refunds.length,
        }}
        pendingOrders={serialize(pendingOrders)}
        approvedOrders={serialize(approvedOrders)}
        rejectedOrders={serialize(rejectedOrders)}
        historyOrders={serialize(historyOrders)}
        refunds={refunds.map((r) => ({
          id: r.id,
          actualPaymentMade: r.actualPaymentMade,
          refundAmountDue: r.refundAmountDue,
          reason: r.reason,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
