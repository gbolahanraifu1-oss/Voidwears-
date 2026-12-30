'use client';

import { useState, useTransition } from 'react';
import { Pill } from '@/components/Pill';
import { initiateCheckout } from '@/actions/checkout';

export function CheckoutForm({
  user,
}: {
  user: { phone: string; whatsapp: string; location: string; houseDetails: string | null };
}) {
  const [sameAsPhone, setSameAsPhone] = useState(user.phone === user.whatsapp);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError('');
    startTransition(async () => {
      const result = await initiateCheckout(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form action={handleSubmit} className="rounded-2xl border border-void-border bg-void-card p-6 space-y-5">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Delivery Details</h2>

      <Field label="Delivery Location" name="deliveryLocation" defaultValue={user.location} required placeholder="City, State" />
      <Field
        label="House / Landmark Details (optional)"
        name="houseDetails"
        defaultValue={user.houseDetails ?? ''}
        required={false}
        placeholder="Gate color, nearest bus-stop, etc."
      />
      <Field label="Phone Number" name="phone" defaultValue={user.phone} required placeholder="+234 801 234 5678" />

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
          <Field label="WhatsApp Number" name="whatsapp" defaultValue={user.whatsapp} required placeholder="+234 801 234 5678" />
        ) : null}
      </div>

      {error ? (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
      ) : null}

      <Pill variant="solid" type="submit" disabled={isPending} className="w-full py-3 mt-2">
        {isPending ? 'Starting payment…' : 'Pay Now'}
      </Pill>
      <p className="text-[11px] text-neutral-500">
        You&apos;ll be redirected to our secure payment partner to complete this one-time payment.
      </p>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string;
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
        type="text"
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent transition-colors"
      />
    </div>
  );
}
