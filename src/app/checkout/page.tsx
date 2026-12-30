import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { formatPrice } from '@/lib/utils';
import { Pill } from '@/components/Pill';
import { CheckoutForm } from '@/components/CheckoutForm';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth');
  }

  const [user, items] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.cartItem.findMany({
      where: { userId: session.user.id },
      include: { product: true, color: true },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  if (!user) redirect('/auth');

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-24 text-center">
        <p className="text-sm text-neutral-400 mb-5">Your cart is empty — add something before checking out.</p>
        <Link href="/shop">
          <Pill variant="solid">Browse the Shop</Pill>
        </Link>
      </div>
    );
  }

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8">
        <CheckoutForm
          user={{
            phone: user.phone,
            whatsapp: user.whatsapp,
            location: user.location,
            houseDetails: user.houseDetails,
          }}
        />

        <div className="rounded-2xl border border-void-border bg-void-card p-6 h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-4">Order Summary</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm gap-3">
                <div className="min-w-0">
                  <p className="truncate">{item.product.name}</p>
                  <p className="text-[11px] text-neutral-500">
                    {item.color ? `${item.color.colorName} · ` : ''}
                    {item.size ? `Size ${item.size} · ` : ''}
                    Qty {item.quantity}
                  </p>
                </div>
                <p className="font-medium flex-shrink-0">{formatPrice(item.product.price * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-void-border mt-4 pt-4 flex items-center justify-between">
            <span className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Total</span>
            <span className="text-xl font-bold">{formatPrice(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
