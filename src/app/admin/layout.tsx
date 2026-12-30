import Link from 'next/link';
import { headers } from 'next/headers';
import { Logo } from '@/components/Logo';
import { requireAdmin } from '@/lib/require-admin';
import { adminLogout } from '@/actions/admin-auth';

export const dynamic = 'force-dynamic';

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/out-of-stock', label: 'Out of Stock' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/refunds', label: 'Refunds' },
  { href: '/admin/support', label: 'Support' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';

  // The login page renders without the authenticated shell — middleware already lets
  // unauthenticated requests through to it, and already redirects everything else away
  // when there's no valid admin session, so we only need to skip requireAdmin() here.
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const admin = await requireAdmin();

  return (
    <div className="min-h-screen flex bg-void-bg">
      <aside className="w-60 flex-shrink-0 border-r border-void-border bg-void-surface hidden md:flex md:flex-col">
        <div className="px-5 py-5 border-b border-void-border">
          <Logo />
          <p className="text-[10px] uppercase tracking-wider text-neutral-500 mt-1.5">Admin Console</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-lg px-3 py-2.5 text-sm text-neutral-300 hover:bg-void-card hover:text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-void-border">
          <p className="px-3 text-xs text-neutral-500 mb-2 truncate">{admin.email}</p>
          <form action={adminLogout}>
            <button
              type="submit"
              className="w-full text-left rounded-lg px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              Log Out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="md:hidden sticky top-0 z-30 border-b border-void-border bg-void-bg/90 backdrop-blur px-4 h-14 flex items-center justify-between">
          <Logo />
          <form action={adminLogout}>
            <button type="submit" className="text-xs text-red-400">
              Log Out
            </button>
          </form>
        </header>

        <div className="md:hidden flex gap-2 overflow-x-auto px-4 py-3 border-b border-void-border scrollbar-none">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex-shrink-0 rounded-full border border-void-border px-3.5 py-1.5 text-[11px] uppercase tracking-wider text-neutral-300"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
