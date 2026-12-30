'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-admin';
import { uploadImage } from '@/lib/storage';
import { SIZE_OPTIONS } from '@/lib/utils';
import type { ActionResult } from './auth';

function dollarsToCents(value: string): number {
  const n = Number(value);
  return Math.round((isNaN(n) ? 0 : n) * 100);
}

export async function createOrUpdateProduct(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const productId = String(formData.get('productId') || '') || null;
  const clothesId = String(formData.get('clothesId') || '').trim();
  const name = String(formData.get('name') || '').trim();
  const priceStr = String(formData.get('price') || '');
  const details = String(formData.get('details') || '').trim() || null;
  const gender = String(formData.get('gender') || 'male') as 'male' | 'female';
  const stockQty = Number(formData.get('stockQty') || 0);
  const hasColors = formData.get('hasColors') === 'on';
  const hasSizes = formData.get('hasSizes') === 'on';
  const manualOos = formData.get('manualOos') === 'on';
  const isActive = formData.get('isActive') !== 'off';
  const selectedSizes = formData.getAll('sizes').map(String);

  if (!clothesId || !name || !priceStr) {
    return { error: 'Clothes ID, name and price are required.' };
  }

  const price = dollarsToCents(priceStr);
  const frontFile = formData.get('frontImage') as File | null;
  const backFile = formData.get('backImage') as File | null;

  let frontUrl: string | undefined;
  let backUrl: string | undefined;

  try {
    if (frontFile && frontFile.size > 0) frontUrl = await uploadImage(frontFile, 'products');
    if (backFile && backFile.size > 0) backUrl = await uploadImage(backFile, 'products');
  } catch (e: any) {
    return { error: e.message };
  }

  let product;
  if (productId) {
    product = await prisma.product.update({
      where: { id: productId },
      data: {
        clothesId,
        name,
        price,
        details,
        gender,
        stockQty,
        hasColors,
        hasSizes,
        manualOos,
        isActive,
        ...(frontUrl ? { defaultFrontUrl: frontUrl } : {}),
        ...(backUrl ? { defaultBackUrl: backUrl } : {}),
      },
    });
  } else {
    if (!frontUrl || !backUrl) {
      return { error: 'Front and back images are required for a new product.' };
    }
    product = await prisma.product.create({
      data: {
        clothesId,
        name,
        price,
        details,
        gender,
        stockQty,
        hasColors,
        hasSizes,
        manualOos,
        isActive,
        defaultFrontUrl: frontUrl,
        defaultBackUrl: backUrl,
      },
    });
  }

  if (hasSizes) {
    for (const size of SIZE_OPTIONS) {
      const isAvailable = selectedSizes.includes(size);
      await prisma.productSize.upsert({
        where: { productId_sizeLabel: { productId: product.id, sizeLabel: size } },
        update: { isAvailable },
        create: { productId: product.id, sizeLabel: size, isAvailable },
      });
    }
  }

  revalidatePath('/admin/products');
  revalidatePath('/shop');
  revalidatePath(`/product/${product.clothesId}`);
  return { success: true };
}

export async function toggleProductActive(productId: string, isActive: boolean) {
  await requireAdmin();
  await prisma.product.update({ where: { id: productId }, data: { isActive } });
  revalidatePath('/admin/products');
  revalidatePath('/shop');
}

export async function updateStock(productId: string, stockQty: number, manualOos?: boolean) {
  await requireAdmin();
  await prisma.product.update({
    where: { id: productId },
    data: { stockQty: Math.max(0, stockQty), ...(manualOos !== undefined ? { manualOos } : {}) },
  });
  revalidatePath('/admin/products');
  revalidatePath('/admin/out-of-stock');
  revalidatePath('/shop');
}

export async function addProductColor(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const productId = String(formData.get('productId') || '');
  const colorName = String(formData.get('colorName') || '').trim();
  const hexCode = String(formData.get('hexCode') || '#000000').trim();
  const stockQty = Number(formData.get('stockQty') || 0);
  const frontFile = formData.get('frontImage') as File | null;
  const backFile = formData.get('backImage') as File | null;

  if (!productId || !colorName) return { error: 'Color name is required.' };

  let frontImageUrl: string | undefined;
  let backImageUrl: string | undefined;
  try {
    if (frontFile && frontFile.size > 0) frontImageUrl = await uploadImage(frontFile, 'products/colors');
    if (backFile && backFile.size > 0) backImageUrl = await uploadImage(backFile, 'products/colors');
  } catch (e: any) {
    return { error: e.message };
  }

  await prisma.productColor.create({
    data: { productId, colorName, hexCode, stockQty, frontImageUrl, backImageUrl },
  });

  await prisma.product.update({ where: { id: productId }, data: { hasColors: true } });

  revalidatePath('/admin/products');
  revalidatePath('/shop');
  return { success: true };
}

export async function deleteProductColor(colorId: string) {
  await requireAdmin();
  await prisma.productColor.delete({ where: { id: colorId } });
  revalidatePath('/admin/products');
}

/**
 * Deletes a product outright when it's safe to (no order history references it — cart
 * items are fine to drop). When it DOES have order history, a hard delete would break
 * that history / violate the FK, so we hide it (isActive=false) instead and say so.
 */
export async function deleteProduct(productId: string): Promise<ActionResult> {
  await requireAdmin();

  const orderItemCount = await prisma.orderItem.count({ where: { productId } });
  if (orderItemCount > 0) {
    await prisma.product.update({ where: { id: productId }, data: { isActive: false } });
    revalidatePath('/admin/products');
    revalidatePath('/shop');
    return { error: 'This product has past orders attached, so it was hidden instead of permanently deleted.' };
  }

  await prisma.cartItem.deleteMany({ where: { productId } });
  await prisma.product.delete({ where: { id: productId } });

  revalidatePath('/admin/products');
  revalidatePath('/shop');
  return { success: true };
}
