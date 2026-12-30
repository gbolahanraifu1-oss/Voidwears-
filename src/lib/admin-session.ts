/**
 * A tiny, dependency-free signed-cookie session for /admin, separate from NextAuth.
 * Admin is a single hardcoded-in-DB role (a User row with isAdmin=true) — not public signup.
 *
 * Uses Web Crypto (SubtleCrypto) so it works identically in the Node.js runtime (route
 * handlers) and the Edge runtime (middleware).
 */

export const ADMIN_COOKIE_NAME = 'voidwears_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET (or NEXTAUTH_SECRET) must be set to use the admin panel.');
  }
  return secret;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(str.length + ((4 - (str.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return base64UrlEncode(new Uint8Array(sig));
}

export interface AdminSessionPayload {
  adminId: string;
  exp: number;
}

export async function createAdminSessionToken(adminId: string): Promise<string> {
  const payload: AdminSessionPayload = {
    adminId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadStr = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await hmac(payloadStr, getSecret());
  return `${payloadStr}.${signature}`;
}

export async function verifyAdminSessionToken(token: string | undefined | null): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  const [payloadStr, signature] = token.split('.');
  if (!payloadStr || !signature) return null;

  try {
    const expectedSig = await hmac(payloadStr, getSecret());
    if (expectedSig !== signature) return null;

    const payload: AdminSessionPayload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadStr)));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
