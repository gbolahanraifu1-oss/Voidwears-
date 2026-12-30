/**
 * Image storage abstraction.
 *
 * Every part of the app that needs to store an uploaded image (product photos,
 * user avatar uploads, etc.) calls `uploadImage()` from this one file. Today it is
 * implemented with Vercel Blob (`@vercel/blob`). To switch to Supabase Storage (or
 * any other provider) later, this is the ONLY file you need to edit — nothing else
 * in the app imports Vercel Blob directly.
 *
 * To swap to Supabase Storage:
 *   1. `npm install @supabase/supabase-js`
 *   2. Replace the body of `uploadImage` below with a Supabase `storage.from(bucket).upload(...)`
 *      call, then return the public URL (`getPublicUrl`).
 *   3. Update the env vars in `.env.example` / README accordingly.
 */

import { put } from '@vercel/blob';

export interface UploadableFile {
  /** Original filename, used to derive an extension. */
  name: string;
  /** Raw bytes of the file. */
  arrayBuffer: () => Promise<ArrayBuffer>;
  type?: string;
}

/**
 * Uploads an image file and returns its public URL.
 * Accepts anything shaped like a web `File`/`Blob` (what you get from a
 * multipart/form-data request in a Next.js Route Handler).
 */
export async function uploadImage(file: UploadableFile, folder = 'uploads'): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      'Image storage is not configured — set BLOB_READ_WRITE_TOKEN (create a Vercel Blob store and copy its token) in your environment.'
    );
  }

  const ext = file.name.includes('.') ? file.name.split('.').pop() : 'webp';
  const key = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const blob = await put(key, buffer, {
    access: 'public',
    contentType: file.type || 'image/webp',
  });

  return blob.url;
}
