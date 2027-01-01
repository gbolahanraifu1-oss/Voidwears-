import type { Metadata } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';
import { SupportBubble } from '@/components/SupportBubble';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'VOID WEARS — 3D Studio Drops',
  description: 'High-fidelity men’s apparel, studio-shot front & back, one drop at a time.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <html lang="en" className="dark">
      <body className="bg-void-bg text-white font-sans antialiased min-h-screen flex flex-col">
        <Nav user={session?.user ?? null} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-void-border mt-24 py-10 text-center text-xs tracking-widest uppercase text-neutral-500">
          Void Wears &copy; {new Date().getFullYear()}
        </footer>
        <SupportBubble
          isAuthenticated={!!session?.user}
          customerAvatarUrl={session?.user?.image ?? null}
        />
      </body>
    </html>
  );
}