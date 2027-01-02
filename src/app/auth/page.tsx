'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pill } from '@/components/Pill';
import { Logo } from '@/components/Logo';
import { registerUser, loginUser } from '@/actions/auth';

type Tab = 'login' | 'signup';

export default function AuthPage() {
  const [tab, setTab] = useState<Tab>('login');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError('');
    startTransition(async () => {
      const action = tab === 'login' ? loginUser : registerUser;
      const result = await action(formData);
      if (result?.error) {
        setError(result.error);
        if (result.error.includes('please log in')) {
          setTab('login');
        }
      } else {
        // Signup → account; Login → home
        router.push(tab === 'signup' ? '/account' : '/');
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-14">
      <div className="flex justify-center mb-8">
        <Logo />
      </div>

      <div className="rounded-2xl border border-void-border bg-void-card p-6 sm:p-8 shadow-card animate-in">
        <div className="inline-flex w-full rounded-full border border-void-border bg-void-surface p-1 mb-7">
          <button
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              tab === 'login' ? 'bg-accent/15 text-accent border border-accent/30' : 'text-neutral-400'
            }`}
          >
            Log In
          </button>
          <button
            onClick={() => {
              setTab('signup');
              setError('');
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              tab === 'signup' ? 'bg-accent/15 text-accent border border-accent/30' : 'text-neutral-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form action={handleSubmit} className="space-y-4">
          {tab === 'signup' ? (
            <Field label="Full Name" name="name" type="text" required placeholder="Jane Doe" />
          ) : null}

          <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
          <Field label="Password" name="password" type="password" required placeholder="••••••••" />

          {tab === 'signup' ? (
            <>
              <Field label="Phone Number" name="phone" type="tel" required placeholder="+234 801 234 5678" />

              <div>
                <label className="flex items-center gap-2 text-xs text-neutral-400 mb-1.5">
                  <input
                    type="checkbox"
                    name="sameAsPhone"
                    checked={sameAsPhone}
                    onChange={(e) => setSameAsPhone(e.target.checked)}
                    className="rounded border-void-border bg-void-surface accent-accent"
                  />
                  WhatsApp number is same as phone
                </label>
                {!sameAsPhone ? (
                  <Field
                    label="WhatsApp Number"
                    name="whatsapp"
                    type="tel"
                    required
                    placeholder="+234 801 234 5678"
                  />
                ) : null}
              </div>

              <Field label="Delivery Location" name="location" type="text" required placeholder="City, State" />
              <Field
                label="House / Landmark Details (optional)"
                name="houseDetails"
                type="text"
                required={false}
                placeholder="Gate color, nearest bus-stop, etc."
              />
            </>
          ) : null}

          {error ? (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          ) : null}

          <Pill variant="solid" type="submit" disabled={isPending} className="w-full py-3 mt-2">
            {isPending ? 'Please wait…' : tab === 'login' ? 'Log In' : 'Create Account'}
          </Pill>
        </form>

        {tab === 'login' ? (
          <p className="text-[11px] text-neutral-500 text-center mt-5">
            Forgot your password?{' '}
            <Link href="/support" className="text-accent hover:underline">
              Contact support
            </Link>{' '}
            and we&apos;ll help you reset it.
          </p>
        ) : (
          <p className="text-[11px] text-neutral-500 text-center mt-5">
            By signing up you agree to receive order updates via WhatsApp/phone.
          </p>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type,
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type: string;
  required: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-xs text-neutral-400 mb-1.5">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent transition-colors"
      />
    </div>
  );
}