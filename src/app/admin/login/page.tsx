'use client';

import { useState, useTransition } from 'react';
import { Logo } from '@/components/Logo';
import { Pill } from '@/components/Pill';
import { adminLogin } from '@/actions/admin-auth';

export default function AdminLoginPage() {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError('');
    startTransition(async () => {
      const result = await adminLogin(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-void-bg px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Logo />
        </div>
        <div className="rounded-2xl border border-void-border bg-void-card p-7 shadow-card">
          <p className="text-xs uppercase tracking-wider text-neutral-500 mb-6 text-center">Admin Console</p>
          <form action={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs text-neutral-400 mb-1.5">
                Admin Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs text-neutral-400 mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            {error ? (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
            ) : null}

            <Pill variant="solid" type="submit" disabled={isPending} className="w-full py-3">
              {isPending ? 'Signing in…' : 'Sign In'}
            </Pill>
          </form>
        </div>
      </div>
    </div>
  );
}
