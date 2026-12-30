'use server';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from '@/lib/admin-session';
import type { ActionResult } from './auth';

export async function adminLogin(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) return { error: 'Enter your admin email and password.' };

  const admin = await prisma.user.findUnique({ where: { email } });
  if (!admin || !admin.isAdmin) return { error: 'Invalid admin credentials.' };

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) return { error: 'Invalid admin credentials.' };

  const token = await createAdminSessionToken(admin.id);
  cookies().set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect('/admin/dashboard');
}

export async function adminLogout() {
  cookies().delete(ADMIN_COOKIE_NAME);
  redirect('/admin/login');
}
