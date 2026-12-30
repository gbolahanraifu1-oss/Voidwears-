import Image from 'next/image';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Pill } from '@/components/Pill';
import { CategorySwitcher } from '@/components/CategorySwitcher';
import { ProductCard } from '@/components/ProductCard';
import { HowItWorks } from '@/components/HowItWorks';

export const dynamic = 'force-dynamic';

async function getShowcaseProducts() {
  try {
    return await prisma.product.findMany({
      where: { isActive: true, gender: 'male' },
      include: { colors: { where: { isAvailable: true } } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const products = await getShowcaseProducts();
  const heroProduct = products[0];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-void-border">
        <div className="absolute inset-0 bg-gradient-to-b from-void-surface to-void-bg" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="animate-in">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] tracking-tight">
              3D STUDIO
              <br />
              DROPS /
              <br />
              SPRING 2027
            </h1>
            <p className="mt-5 text-sm text-neutral-400 uppercase tracking-widest">
              Men&apos;s Collection — High-Fidelity Garments
            </p>
            <Link href="/shop" className="inline-block mt-8">
              <Pill variant="solid" className="px-8 py-3 text-sm">
                Explore Collection
              </Pill>
            </Link>

            <div className="mt-10">
              <CategorySwitcher />
            </div>
          </div>

          <div className="relative flex items-center justify-center h-[360px] sm:h-[420px] animate-in">
            <div className="absolute bottom-10 w-[70%] h-20 pedestal-glow rounded-full" />
            <div className="absolute bottom-8 w-[55%] h-4 bg-white/90 rounded-full shadow-glow" />
            <div className="absolute bottom-6 w-[60%] h-10 bg-void-card2 rounded-2xl border border-white/10" />

            <span className="absolute top-6 right-4 w-3 h-3 rounded-full bg-accent/60 animate-float" />
            <span
              className="absolute top-20 left-2 w-2 h-2 rounded-full bg-white/40 animate-float"
              style={{ animationDelay: '1s' }}
            />

            {heroProduct ? (
              <div className="relative z-10 w-[55%] max-w-[260px] aspect-[3/4]">
                <Image
                  src={heroProduct.defaultFrontUrl}
                  alt={heroProduct.name}
                  fill
                  sizes="300px"
                  className="object-contain drop-shadow-2xl"
                  priority
                />
              </div>
            ) : (
              <div className="relative z-10 w-[55%] max-w-[260px] aspect-[3/4] rounded-xl bg-void-card2 border border-void-border" />
            )}

            <div className="absolute top-2 right-2 rounded-full border border-void-border bg-void-card/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              Interactive 3D Preview
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Premium Showcase</h2>
          <Link href="/shop" className="text-xs uppercase tracking-wider text-accent hover:underline">
            View all
          </Link>
        </div>

        {products.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No products yet — run <code className="text-accent">npm run prisma:seed</code> to load sample drops.
          </p>
        ) : (
          <div className="flex gap-4 overflow-x-auto scrollbar-none pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  clothesId: p.clothesId,
                  name: p.name,
                  price: p.price,
                  defaultFrontUrl: p.defaultFrontUrl,
                  defaultBackUrl: p.defaultBackUrl,
                  stockQty: p.stockQty,
                  manualOos: p.manualOos,
                  hasSizes: p.hasSizes,
                  colors: p.colors,
                }}
              />
            ))}
          </div>
        )}
      </section>

      <HowItWorks />
    </div>
  );
}
