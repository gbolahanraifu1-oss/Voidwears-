'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/actions/auth';

interface NavUser {
  id: string;
  name?: string | null;
  userTag: string;
  image?: string | null;
}

const LOGGED_IN_LINKS = [
  { href: '/account?tab=profile', label: 'Profile' },
  { href: '/cart', label: 'Cart' },
  { href: '/account?tab=pending', label: 'Pending' },
  { href: '/account?tab=approved', label: 'Approved' },
  { href: '/account?tab=rejected', label: 'Rejected' },
  { href: '/account?tab=history', label: 'History' },
  { href: '/account?tab=refunds', label: 'Refunds' },
  { href: '/support', label: 'Support' },
  { href: '/shop', label: 'Shop' },
] as const;

const GUEST_LINKS = [
  { href: '/auth', label: 'Log In / Sign Up' },
  { href: '/shop', label: 'Shop' },
  { href: '/support', label: 'Support' },
] as const;

export function NavSidebar({ user }: { user: NavUser | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const links = user ? LOGGED_IN_LINKS : GUEST_LINKS;

  return (
    <>
      {/* Hamburger / X button — sits after search, before profile pic */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        className="relative z-[60] w-9 h-9 flex items-center justify-center rounded-lg border border-void-border text-neutral-200 hover:border-neutral-500 transition-colors"
      >
        {open ? (
          /* X */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          /* 3 lines */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
      </button>

      {/* Backdrop */}
      {open ? (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar panel */}
      <aside
        className={`fixed top-0 right-0 z-[55] h-full w-[min(100vw-3rem,20rem)] bg-void-surface border-l border-void-border shadow-card flex flex-col transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-void-border flex items-center gap-3">
          {user ? (
            <>
              <div className="relative w-10 h-10 rounded-full overflow-hidden border border-void-border bg-void-card2 flex-shrink-0">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.userTag}
                    fill
                    sizes="40px"
                    className="object-cover"
                    unoptimized={user.image.includes('dicebear')}
                  />
                ) : (
                  <div className="w-full h-full bg-void-card2" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{user.name ?? user.userTag}</p>
                <p className="text-[10px] text-neutral-500 truncate">@{user.userTag}</p>
              </div>
            </>
          ) : (
            <p className="text-sm font-semibold text-neutral-300">Guest</p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-3 text-sm text-neutral-200 hover:bg-void-card hover:text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {user ? (
          <div className="px-3 py-4 border-t border-void-border">
            <form action={logoutUser}>
              <button
                type="submit"
                className="w-full text-left rounded-lg px-3 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
              >
                Log Out
              </button>
            </form>
          </div>
        ) : null}
      </aside>
    </>
  );
}