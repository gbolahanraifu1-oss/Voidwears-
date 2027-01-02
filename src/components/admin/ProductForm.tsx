'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Pill } from '@/components/Pill';
import { SIZE_OPTIONS } from '@/lib/utils';
import { createOrUpdateProduct, deleteProduct, toggleProductActive } from '@/actions/admin-catalog';
import { ImageUploadWithBgRemove } from '@/components/admin/ImageUploadWithBgRemove';

export interface ProductFormData {
  id: string;
  clothesId: string;
  name: string;
  price: number; // minor units
  details: string | null;
  gender: 'male' | 'female';
  stockQty: number;
  manualOos: boolean;
  isActive: boolean;
  hasColors: boolean;
  hasSizes: boolean;
  defaultFrontUrl: string;
  defaultBackUrl: string;
  sizes: { sizeLabel: string; isAvailable: boolean }[];
}

export function ProductForm({ product }: { product?: ProductFormData }) {
  const router = useRouter();
  const isEdit = !!product;
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const [hasColors, setHasColors] = useState(product?.hasColors ?? false);
  const [hasSizes, setHasSizes] = useState(product?.hasSizes ?? false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(
    product?.sizes.filter((s) => s.isAvailable).map((s) => s.sizeLabel) ?? []
  );

  function handleSubmit(formData: FormData) {
    setError('');
    if (product) formData.set('productId', product.id);
    for (const size of selectedSizes) formData.append('sizes', size);

    startTransition(async () => {
      const result = await createOrUpdateProduct(formData);
      if (result.error) {
        setError(result.error);
      } else {
        router.push('/admin/products');
        router.refresh();
      }
    });
  }

  function handleDelete() {
    if (!product) return;
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    startTransition(async () => {
      const result = await deleteProduct(product.id);
      if (result.error) {
        alert(result.error);
      }
      router.push('/admin/products');
      router.refresh();
    });
  }

  function handleToggleHide() {
    if (!product) return;
    startTransition(async () => {
      await toggleProductActive(product.id, !product.isActive);
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="space-y-6 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField label="Clothes ID" name="clothesId" defaultValue={product?.clothesId} required />
        <TextField label="Name" name="name" defaultValue={product?.name} required />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField
          label="Price (USD)"
          name="price"
          type="number"
          step="0.01"
          defaultValue={product ? (product.price / 100).toFixed(2) : undefined}
          required
        />
        <div>
          <label className="block text-xs text-neutral-400 mb-1.5">Gender</label>
          <select
            name="gender"
            defaultValue={product?.gender ?? 'male'}
            className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs text-neutral-400 mb-1.5">Description / Details</label>
        <textarea
          name="details"
          defaultValue={product?.details ?? ''}
          rows={4}
          className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent resize-y"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ImageUploadWithBgRemove label="Front Image" name="frontImage" currentUrl={product?.defaultFrontUrl} required={!isEdit} />
        <ImageUploadWithBgRemove label="Back Image" name="backImage" currentUrl={product?.defaultBackUrl} required={!isEdit} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField label="Stock Quantity" name="stockQty" type="number" defaultValue={product?.stockQty ?? 0} required />
        <div className="flex items-end gap-5 pb-2.5">
          <CheckboxField label="Manual Out of Stock" name="manualOos" defaultChecked={product?.manualOos} />
          {/* The action reads isActive as `!== 'off'`, so unchecking must still send an
              explicit "off" — the checkbox (when checked) must appear before that hidden
              fallback in the DOM, since FormData.get() returns the FIRST same-named entry. */}
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <input
              type="checkbox"
              name="isActive"
              value="on"
              defaultChecked={product?.isActive ?? true}
              className="rounded border-void-border bg-void-surface accent-accent w-4 h-4"
            />
            Active / Visible
          </label>
          <input type="hidden" name="isActive" value="off" />
        </div>
      </div>

      <div>
        <CheckboxField
          label="This product has color variants"
          name="hasColors"
          checked={hasColors}
          onChange={setHasColors}
        />
        {hasColors && !isEdit ? (
          <p className="text-[11px] text-neutral-500 mt-2">Save the product first, then add color variants below.</p>
        ) : null}
      </div>

      <div>
        <CheckboxField
          label="This product has size options (S / M / L / XL)"
          name="hasSizes"
          checked={hasSizes}
          onChange={setHasSizes}
        />
        {hasSizes ? (
          <div className="flex gap-2 mt-3">
            {SIZE_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() =>
                  setSelectedSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
                }
                className={`w-10 h-10 rounded-lg border text-xs font-semibold transition-colors ${
                  selectedSizes.includes(s)
                    ? 'bg-accent/15 border-accent text-accent'
                    : 'border-void-border text-neutral-300 hover:border-neutral-500'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Pill variant="solid" type="submit" disabled={isPending} className="px-8">
          {isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Product'}
        </Pill>
        {isEdit ? (
          <>
            <Pill variant="outline" type="button" disabled={isPending} onClick={handleToggleHide}>
              {product!.isActive ? 'Hide from Shop' : 'Unhide'}
            </Pill>
            <Pill
              variant="outline"
              type="button"
              disabled={isPending}
              onClick={handleDelete}
              className="border-red-500/30 text-red-400 hover:border-red-500"
            >
              Delete
            </Pill>
          </>
        ) : null}
      </div>
    </form>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  required,
  type = 'text',
  step,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  required?: boolean;
  type?: string;
  step?: string;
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
        step={step}
        defaultValue={defaultValue}
        required={required}
        className="w-full bg-void-surface border border-void-border rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-accent"
      />
    </div>
  );
}

function CheckboxField({
  label,
  name,
  defaultChecked,
  checked,
  onChange,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-neutral-300">
      <input
        type="checkbox"
        name={name}
        defaultChecked={onChange ? undefined : defaultChecked}
        checked={onChange ? checked : undefined}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="rounded border-void-border bg-void-surface accent-accent w-4 h-4"
      />
      {label}
    </label>
  );
}

function ImageField({
  label,
  name,
  currentUrl,
  required,
}: {
  label: string;
  name: string;
  currentUrl?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-neutral-400 mb-1.5">{label}</label>
      {currentUrl ? (
        <div className="relative w-full aspect-[3/4] max-w-[140px] rounded-lg overflow-hidden bg-void-card2 border border-void-border mb-2">
          <Image src={currentUrl} alt={label} fill sizes="140px" className="object-cover" />
        </div>
      ) : null}
      <input
        type="file"
        name={name}
        accept="image/*"
        required={required && !currentUrl}
        className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-void-card2 file:px-3 file:py-2 file:text-xs file:text-neutral-200 file:uppercase file:tracking-wider"
      />
      {currentUrl ? <p className="text-[10px] text-neutral-500 mt-1">Leave empty to keep the current image.</p> : null}
    </div>
  );
}
