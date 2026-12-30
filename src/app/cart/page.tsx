import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { formatPrice } from '@/lib/utils';
import { Pill } from '@/components/Pill';
import { CartRow } from '@/components/CartRow';

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth');
  }

  const items = await prisma.cartItem.findMany({
    where: { userId: session.user.id },
    include: { product: true, color: true },
    orderBy: { updatedAt: 'desc' },
  });

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold mb-8">Your Cart</h1>

      {items.length === 0 ? (
        <div className="text-center py-24 border border-void-border rounded-2xl bg-void-card">
          <p className="text-sm text-neutral-400 mb-5">Your cart is empty.</p>
          <Link href="/shop">
            <Pill variant="solid">Browse the Shop</Pill>
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {items.map((item) => {
              const liveStock = item.colorId && item.color ? item.color.stockQty : item.product.stockQty;
              return (
                <CartRow
                  key={item.id}
                  item={{
                    id: item.id,
                    quantity: item.quantity,
                    size: item.size,
                    colorName: item.color?.colorName ?? null,
                    colorHex: item.color?.hexCode ?? null,
                    liveStock,
                    product: {
                      name: item.product.name,
                      clothesId: item.product.clothesId,
                      price: item.product.price,
                      imageUrl: item.color?.frontImageUrl || item.product.defaultFrontUrl,
                    },
                  }}
                />
              );
            })}
          </div>

          <div className="mt-8 rounded-2xl border border-void-border bg-void-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-neutral-400">Total</p>
              <p className="text-2xl font-bold mt-1">{formatPrice(total)}</p>
            </div>
            <Link href="/checkout">
              <Pill variant="solid" className="w-full sm:w-auto px-10 py-3 text-sm">
                Pay Now
              </Pill>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
