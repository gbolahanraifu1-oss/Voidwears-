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

export function NavSidebar({ user }: { user: NavUser | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      {/* Hamburger — mobile only, never on desktop */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        className="md:hidden relative z-[70] w-9 h-9 flex items-center justify-center rounded-lg border border-[#333] bg-[#111] text-white"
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

      {/* Backdrop — mobile only */}
      {open ? (
        <div
          className="md:hidden fixed inset-0 z-[60] bg-black/80"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar panel — mobile only */}
      <aside
        className={`md:hidden fixed top-0 right-0 z-[65] h-[100dvh] w-[18rem] max-w-[85vw] flex flex-col border-l border-[#222] transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ backgroundColor: '#0a0a0a' }}
      >
        <div
          className="px-5 py-5 border-b border-[#222] flex items-center gap-3"
          style={{ backgroundColor: '#0a0a0a' }}
        >
          {user ? (
            <>
              <div className="relative w-10 h-10 rounded-full overflow-hidden border border-[#333] bg-[#1a1a1a] shrink-0">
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
                <p className="text-sm font-semibold truncate" style={{ color: '#ffffff' }}>
                  {user.name ?? user.userTag}
                </p>
                <p className="text-[10px] truncate" style={{ color: '#a3a3a3' }}>
                  @{user.userTag}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm font-semibold" style={{ color: '#ffffff' }}>
              Guest
            </p>
          )}
        </div>

        <div
          className="px-3 py-3"
          style={{
            backgroundColor: '#0a0a0a',
            overflowY: 'auto',
            flex: '1 1 auto',
            minHeight: '12rem',
          }}
        >
          {/* Home first */}
          <SideLink href="/" onClick={() => setOpen(false)}>
            Home
          </SideLink>

          {user ? (
            <>
              <SideLink href="/account?tab=profile" onClick={() => setOpen(false)}>
                Profile
              </SideLink>
              <SideLink href="/cart" onClick={() => setOpen(false)}>
                Cart
              </SideLink>
              <SideLink href="/account?tab=pending" onClick={() => setOpen(false)}>
                Pending
              </SideLink>
              <SideLink href="/account?tab=approved" onClick={() => setOpen(false)}>
                Approved
              </SideLink>
              <SideLink href="/account?tab=rejected" onClick={() => setOpen(false)}>
                Rejected
              </SideLink>
              <SideLink href="/account?tab=history" onClick={() => setOpen(false)}>
                History
              </SideLink>
              <SideLink href="/account?tab=refunds" onClick={() => setOpen(false)}>
                Refunds
              </SideLink>
              <SideLink href="/support" onClick={() => setOpen(false)}>
                Support
              </SideLink>
              <SideLink href="/shop" onClick={() => setOpen(false)}>
                Shop
              </SideLink>
            </>
          ) : (
            <>
              <SideLink href="/auth" onClick={() => setOpen(false)}>
                Log In / Sign Up
              </SideLink>
              <SideLink href="/shop" onClick={() => setOpen(false)}>
                Shop
              </SideLink>
              <SideLink href="/support" onClick={() => setOpen(false)}>
                Support
              </SideLink>
            </>
          )}
        </div>

        {user ? (
          <div className="px-3 py-2 border-t border-[#222]" style={{ backgroundColor: '#0a0a0a' }}>
            <form action={logoutUser}>
              <button
                type="submit"
                className="w-full text-left rounded-lg px-3 py-3 text-sm font-medium"
                style={{ color: '#f87171' }}
              >
                Log Out
              </button>
            </form>
          </div>
        ) : null}

        <div
          className="px-5 py-5 border-t border-[#222] flex items-center justify-center"
          style={{ backgroundColor: '#0a0a0a' }}
        >
          <Logo />
        </div>
      </aside>
    </>
  );
}

function SideLink({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block rounded-lg px-3 py-3 text-sm font-medium"
      style={{ color: '#ffffff' }}
    >
      {children}
    </Link>
  );
}