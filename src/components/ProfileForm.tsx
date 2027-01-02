'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { updateProfile, updateAvatar, logoutUser } from '@/actions/auth';
import { Pill } from '@/components/Pill';

interface UserData {
  userTag: string;
  name: string;
  email: string;
  avatarUrl: string;
  phone: string;
  whatsapp: string;
  location: string;
  houseDetails: string | null;
}

export function ProfileForm({ user }: { user: UserData }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [isUploading, startUploadTransition] = useTransition();
  const [sameAsPhone, setSameAsPhone] = useState(user.phone === user.whatsapp);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatarError, setAvatarError] = useState('');

  function handleSubmit(formData: FormData) {
    setMessage('');
    setError('');
    startTransition(async () => {
      const result = await updateProfile(formData);
      if (result.error) setError(result.error);
      else {
        setMessage('Profile updated.');
        router.refresh();
      }
    });
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError('');
    const formData = new FormData();
    formData.set('avatar', file);
    startUploadTransition(async () => {
      const result = await updateAvatar(formData);
      if (result.error) setAvatarError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {/* Welcome banner + Continue for new signups */}
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">Welcome to Void Wears</p>
          <p className="text-xs text-neutral-400 mt-1">
            Review your details, set a profile photo, then continue to the shop.
          </p>
        </div>
        <Link href="/">
          <Pill variant="solid" className="px-6 py-2.5 text-sm whitespace-nowrap">
            Continue to Shop
          </Pill>
        </Link>
      </div>

      <div className="rounded-2xl border border-void-border bg-void-card p-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="relative w-16 h-16 rounded-full overflow-hidden border border-void-border bg-void-card2">
              <Image
                src={user.avatarUrl}
                alt={user.userTag}
                fill
                sizes="64px"
                className="object-cover"
                unoptimized={user.avatarUrl?.includes('dicebear')}
              />
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-accent text-black flex items-center justify-center text-[10px] font-bold border-2 border-void-card"
              aria-label="Change avatar"
            >
              {isUploading ? '…' : '+'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-neutral-500">@{user.userTag}</p>
            <p className="text-xs text-neutral-500">{user.email}</p>
          </div>
          <form action={() => logoutUser()} className="ml-auto">
            <Pill variant="outline" type="submit" className="text-[11px]">
              Log Out
            </Pill>
          </form>
        </div>
        {avatarError ? <p className="text-xs text-red-400 mt-3">{avatarError}</p> : null}
      </div>

      <form action={handleSubmit} className="rounded-2xl border border-void-border bg-void-card p-6 space-y-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Delivery Info</h2>

        <Field label="Delivery Location" name="location" defaultValue={user.location} />
        <Field
          label="House / Landmark Details (optional)"
          name="houseDetails"
          defaultValue={user.houseDetails ?? ''}
        />
        <Field label="Phone Number" name="phone" defaultValue={user.phone} />

        <div>
          <label className="flex items-center gap-2 text-xs text-neutral-400 mb-1.5">
            <input
              type="checkbox"
              checked={sameAsPhone}
              onChange={(e) => setSameAsPhone(e.target.checked)}
              className="rounded border-void-border bg-void-surface accent-accent"
            />
            WhatsApp number is same as phone
          </label>
          {!sameAsPhone ? (
            <Field label="WhatsApp Number" name="whatsapp" defaultValue={user.whatsapp} />
          ) : (
            <input type="hidden" name="whatsapp" defaultValue={user.phone} />
          )}
        </div>

        {error ? (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="text-xs text-accent bg-accent/10 border border-accent/20 rounded-lg px-3 py-2">
            {message}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Pill variant="solid" type="submit" disabled={isPending} className="px-8">
            {isPending ? 'Saving…' : 'Save Changes'}
          </Pill>
          <Link href="/">
            <Pill variant="outline" className="px-8">
              Continue to Shop
            </Pill>
          </Link>
        </div>
      </form>
    </div>
  );
}

function Field({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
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
        className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent transition-colors"
      />
    </div>
  );
}