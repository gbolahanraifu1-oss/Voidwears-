'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { signIn, signOut, auth } from '@/lib/auth';
import { dicebearAvatarUrl, slugifyTag } from '@/lib/utils';
import { uploadImage } from '@/lib/storage';

export interface ActionResult {
  error?: string;
  success?: boolean;
}

export async function registerUser(formData: FormData): Promise<ActionResult> {
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  const phone = String(formData.get('phone') || '').trim();
  const whatsappRaw = String(formData.get('whatsapp') || '').trim();
  const sameAsPhone = formData.get('sameAsPhone') === 'on';
  const whatsapp = sameAsPhone ? phone : whatsappRaw;
  const location = String(formData.get('location') || '').trim();
  const houseDetails = String(formData.get('houseDetails') || '').trim() || null;

  if (!name || !email || !password || !phone || !whatsapp || !location) {
    return { error: 'Please fill in all required fields.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: 'An account with that email already exists.' };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone,
      whatsapp,
      location,
      houseDetails,
      userTag: slugifyTag(name),
      avatarUrl: '',
    },
  });

  const avatarUrl = dicebearAvatarUrl(user.id);
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl } });

  try {
    await signIn('credentials', { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: 'Account created — please log in.' };
    }
    throw err;
  }

  redirect('/account');
}

export async function loginUser(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: 'Enter your email and password.' };
  }

  try {
    await signIn('credentials', { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: 'Invalid email or password.' };
    }
    throw err;
  }

  redirect('/account');
}

export async function logoutUser() {
  await signOut({ redirect: false });
  redirect('/');
}

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth');
  }
  return session.user;
}

export async function updateProfile(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Not signed in.' };

  const phone = String(formData.get('phone') || '').trim();
  const whatsapp = String(formData.get('whatsapp') || '').trim();
  const location = String(formData.get('location') || '').trim();
  const houseDetails = String(formData.get('houseDetails') || '').trim() || null;

  await prisma.user.update({
    where: { id: session.user.id },
    data: { phone, whatsapp, location, houseDetails },
  });

  return { success: true };
}

export async function updateAvatar(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Not signed in.' };

  const file = formData.get('avatar') as File | null;
  if (!file || file.size === 0) return { error: 'Please choose an image.' };

  try {
    const url = await uploadImage(file, 'avatars');
    await prisma.user.update({ where: { id: session.user.id }, data: { avatarUrl: url } });
  } catch (e: any) {
    return { error: e.message };
  }

  return { success: true };
}
