import { prisma } from '@/lib/prisma';
import { RefundRow } from '@/components/admin/RefundRow';

export const dynamic = 'force-dynamic';

export default async function AdminRefundsPage() {
  const refunds = await prisma.refund.findMany({
    include: { order: true, user: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Refunds</h1>
      <p className="text-sm text-neutral-500 mb-8">
        Actual payment made vs. the refund amount owed back to the customer, with payout details.
      </p>

      {refunds.length === 0 ? (
        <p className="text-sm text-neutral-500 text-center py-16">No refunds on file.</p>
      ) : (
        <div className="rounded-2xl border border-void-border bg-void-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-void-border text-left text-[10px] uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Actual Payment Made</th>
                  <th className="px-4 py-3 font-medium">Refund Amount Due</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Payout Details</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Save</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((r) => (
                  <RefundRow
                    key={r.id}
                    refund={{
                      id: r.id,
                      orderPurchaseId: r.order.purchaseId,
                      customerName: r.user.name,
                      customerEmail: r.user.email,
                      actualPaymentMade: r.actualPaymentMade,
                      refundAmountDue: r.refundAmountDue,
                      reason: r.reason,
                      bankName: r.bankName,
                      accountNumber: r.accountNumber,
                      accountName: r.accountName,
                      status: r.status,
                      createdAt: r.createdAt.toISOString(),
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
