import Link from 'next/link';
import Image from 'next/image';
import { Logo } from '@/components/Logo';
import { getCartCount } from '@/actions/cart';
import { NavSidebar } from '@/components/NavSidebar';

interface NavUser {
  id: string;
  name?: string | null;
  userTag: string;
  image?: string | null;
}

export async function Nav({ user }: { user: NavUser | null }) {
  const cartCount = user ? await getCartCount() : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-void-border bg-void-bg/90 backdrop-blur supports-[backdrop-filter]:bg-void-bg/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/">
          <Logo />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-xs font-medium uppercase tracking-wider text-neutral-300">
          <Link href="/shop" className="hover:text-white transition-colors">
            Shop
          </Link>
          <Link href="/shop?sort=new" className="hover:text-white transition-colors">
            New Drops
          </Link>
          <Link href={user ? '/account' : '/auth'} className="hover:text-white transition-colors">
            Account
          </Link>
          <Link href="/support" className="hover:text-white transition-colors">
            Support
          </Link>
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link href={user ? '/cart' : '/auth'} className="relative" aria-label="Cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="9" cy="21" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="18" cy="21" r="1.4" fill="currentColor" stroke="none" />
              <path d="M2.5 3h2l2.2 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L21 7H5.3" />
            </svg>
            {cartCount > 0 ? (
              <span className="absolute -top-2 -right-2 bg-accent text-black text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {cartCount > 9 ? '9+' : cartCount}
              </span>
            ) : null}
          </Link>

          <Link href="/shop" aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
          </Link>

          {/* Hamburger menu — after search, before profile */}
          <NavSidebar user={user} />

          <Link href={user ? '/account' : '/auth'} className="flex items-center gap-2">
            {user?.image ? (
              <Image
                src={user.image}
                alt={user.userTag}
                width={28}
                height={28}
                className="rounded-full border border-void-border"
                unoptimized={user.image.includes('dicebear')}
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-void-card2 border border-void-border" />
            )}
            <span className="hidden sm:inline text-xs text-neutral-300">{user?.userTag ?? 'guest'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}