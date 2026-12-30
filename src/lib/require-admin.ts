import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/admin-session';

/** Call from an admin page/layout/server-action to get the current admin, or redirect to login. */
export async function requireAdmin() {
  const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
  const payload = await verifyAdminSessionToken(token);
  if (!payload) {
    redirect('/admin/login');
  }

  const admin = await prisma.user.findUnique({ where: { id: payload.adminId } });
  if (!admin || !admin.isAdmin) {
    redirect('/admin/login');
  }

  return admin!;
}
