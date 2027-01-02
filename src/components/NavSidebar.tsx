'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/Logo';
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

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
      {/* Hamburger / X */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        className="relative z-[70] w-9 h-9 flex items-center justify-center rounded-lg border border-[#333] bg-[#111] text-white hover:border-[#555] transition-colors"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
      </button>

      {/* Backdrop */}
      {open ? (
        <div
          className="fixed inset-0 z-[60] bg-black/80"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Solid sidebar panel */}
      <aside
        className={`fixed top-0 right-0 z-[65] h-full w-[min(100vw-2.5rem,18rem)] flex flex-col border-l border-[#222] transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ backgroundColor: '#0a0a0a' }}
      >
        {/* User header */}
        <div className="px-5 py-5 border-b border-[#222] flex items-center gap-3 flex-shrink-0" style={{ backgroundColor: '#0a0a0a' }}>
          {user ? (
            <>
              <div className="relative w-10 h-10 rounded-full overflow-hidden border border-[#333] bg-[#1a1a1a] flex-shrink-0">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.userTag}
                    fill
                    sizes="40px"
                    className="object-cover"
                    unoptimized={user.image.includes('dicebear')}
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.name ?? user.userTag}</p>
                <p className="text-[10px] text-neutral-400 truncate">@{user.userTag}</p>
              </div>
            </>
          ) : (
            <p className="text-sm font-semibold text-white">Guest</p>
          )}
        </div>

        {/* Menu links — always visible white text */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" style={{ backgroundColor: '#0a0a0a' }}>
          {links.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-3 text-sm font-medium text-white hover:bg-[#1a1a1a] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        {user ? (
          <div className="px-3 py-3 border-t border-[#222] flex-shrink-0" style={{ backgroundColor: '#0a0a0a' }}>
            <form action={logoutUser}>
              <button
                type="submit"
                className="w-full text-left rounded-lg px-3 py-3 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
              >
                Log Out
              </button>
            </form>
          </div>
        ) : null}

        {/* Animated Void Wears logo at bottom */}
        <div
          className="px-5 py-5 border-t border-[#222] flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: '#0a0a0a' }}
        >
          <Logo />
        </div>
      </aside>
    </>
  );
}