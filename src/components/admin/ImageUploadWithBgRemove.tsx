'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

type Mode = 'auto' | 'browser' | 'off';

/**
 * Admin image slot with optional background removal.
 *
 * Modes:
 *  - auto:    try VPS /api/media/remove-bg → on 503 fall back to browser WASM
 *  - browser: force @imgly/background-removal in the browser
 *  - off:     keep original photo (studio shots)
 *
 * On accept, writes a File into a hidden <input name={name}> so the parent
 * product form still submits normally.
 */
export function ImageUploadWithBgRemove({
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
  const fileRef = useRef<HTMLInputElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>('auto');
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [finalFile, setFinalFile] = useState<File | null>(null);

  useEffect(() => {
    const input = hiddenInputRef.current;
    if (!input) return;
    const dt = new DataTransfer();
    if (finalFile) {
      dt.items.add(finalFile);
    }
    input.files = dt.files;
  }, [finalFile]);

  async function runBrowserRemoval(file: File): Promise<Blob> {
    if (typeof window === 'undefined') {
      throw new Error('Background removal can only run in the browser.');
    }

    // Prevent webpack/Terser from bundling ort.node.min.mjs / ort.webgpu.bundle.min.mjs at build time
    const dynamicImport = new Function('specifier', 'return import(specifier);') as (
      specifier: string
    ) => Promise<{ removeBackground: (src: Blob | File | string) => Promise<Blob> }>;

    const { removeBackground } = await dynamicImport('@imgly/background-removal');

    // Slight downscale for mobile CPU safety
    const bitmap = await createImageBitmap(file);
    const maxW = 1280;
    const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode canvas image.'));
      }, 'image/png');
    });

    return await removeBackground(blob);
  }

  async function processFile(file: File) {
    setError('');
    setStatus('');
    setBusy(true);
    setPreview(null);
    setFinalFile(null);

    try {
      if (mode === 'off') {
        setFinalFile(file);
        setPreview(URL.createObjectURL(file));
        setStatus('Original kept (no BG removal).');
        setBusy(false);
        return;
      }

      // Prefer VPS when mode is auto
      if (mode === 'auto') {
        const fd = new FormData();
        fd.set('image', file);
        fd.set('mode', 'auto');
        const res = await fetch('/api/media/remove-bg', { method: 'POST', body: fd });
        if (res.ok) {
          const data = await res.json();
          if (data.url) {
            setPreview(data.url);
            setStatus('VPS cutout ready. Accept to use.');
            const remoteBlob = await fetch(data.url).then((r) => r.blob());
            const f = new File([remoteBlob], `${name}.webp`, { type: remoteBlob.type || 'image/webp' });
            setFinalFile(f);
            setBusy(false);
            return;
          }
        }
        // 503 / fallback flag → browser
        if (res.status === 503 || mode === 'auto') {
          setStatus('VPS unavailable — running browser removal…');
        }
      }

      // Browser WASM path
      setStatus('Removing background in browser…');
      const cutout = await runBrowserRemoval(file);
      const f = new File([cutout], `${name}-cutout.png`, { type: 'image/png' });
      setFinalFile(f);
      setPreview(URL.createObjectURL(cutout));
      setStatus('Browser cutout ready. Inspect edges, then accept.');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Background removal failed';
      setError(msg);
      // Fall back to original so admin can still save
      setFinalFile(file);
      setPreview(URL.createObjectURL(file));
    } finally {
      setBusy(false);
    }
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    void processFile(file);
  }

  function useOriginal() {
    const raw = fileRef.current?.files?.[0];
    if (!raw) return;
    setFinalFile(raw);
    setPreview(URL.createObjectURL(raw));
    setStatus('Using original photo.');
    setError('');
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs text-neutral-400">{label}</label>

      {/* Mode toggle */}
      <div className="flex flex-wrap gap-1.5">
        {(['auto', 'browser', 'off'] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wider border transition-colors ${
              mode === m
                ? 'border-accent bg-accent/15 text-accent'
                : 'border-void-border text-neutral-400 hover:text-white'
            }`}
          >
            {m === 'auto' ? 'VPS Auto' : m === 'browser' ? 'Browser' : 'Off'}
          </button>
        ))}
      </div>

      {/* Current saved image */}
      {currentUrl && !preview ? (
        <div className="relative w-full aspect-[3/4] max-w-[140px] rounded-lg overflow-hidden bg-void-card2 border border-void-border">
          <Image src={currentUrl} alt={label} fill sizes="140px" className="object-cover" />
        </div>
      ) : null}

      {/* Dark-background cutout preview */}
      {preview ? (
        <div className="relative w-full aspect-[3/4] max-w-[180px] rounded-lg overflow-hidden border border-void-border bg-[#111]">
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'linear-gradient(45deg,#222 25%,transparent 25%),linear-gradient(-45deg,#222 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#222 75%),linear-gradient(-45deg,transparent 75%,#222 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0,0 8px,8px -8px,-8px 0',
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Preview" className="relative w-full h-full object-contain" />
        </div>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={onPick}
        className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-void-card2 file:px-3 file:py-2 file:text-xs file:text-neutral-200"
      />

      {/* Real form field the server action reads */}
      <input
        ref={hiddenInputRef}
        id={`hidden-${name}`}
        type="file"
        name={name}
        accept="image/*"
        required={required && !currentUrl && !finalFile}
        className="hidden"
        onChange={() => undefined}
      />

      {busy ? <p className="text-[11px] text-accent">Processing…</p> : null}
      {status ? <p className="text-[11px] text-neutral-400">{status}</p> : null}
      {error ? <p className="text-[11px] text-red-400">{error}</p> : null}

      {preview ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStatus('Accepted — will upload on Save.');
            }}
            className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-[10px] uppercase tracking-wider text-accent"
          >
            Accept & Continue
          </button>
          <button
            type="button"
            onClick={useOriginal}
            className="rounded-full border border-void-border px-3 py-1.5 text-[10px] uppercase tracking-wider text-neutral-300"
          >
            Use Original
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const raw = fileRef.current?.files?.[0];
              if (!raw) return;
              setMode('browser');
              setBusy(true);
              setStatus('Re-running in browser…');
              try {
                const cutout = await runBrowserRemoval(raw);
                const f = new File([cutout], `${name}-cutout.png`, { type: 'image/png' });
                setFinalFile(f);
                setPreview(URL.createObjectURL(cutout));
                setStatus('Browser cutout ready.');
              } catch (e: unknown) {
                setError(e instanceof Error ? e.message : 'Failed');
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-full border border-void-border px-3 py-1.5 text-[10px] uppercase tracking-wider text-neutral-300"
          >
            Re-run in Browser
          </button>
        </div>
      ) : null}

      {currentUrl && !preview ? (
        <p className="text-[10px] text-neutral-500">Leave empty to keep the current image.</p>
      ) : null}
    </div>
  );
}
