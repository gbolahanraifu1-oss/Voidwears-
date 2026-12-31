import Link from 'next/link';
import { ProductForm } from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default function NewProductPage() {
  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/products" className="text-xs text-neutral-500 hover:text-white">
          ← Products
        </Link>
      </div>
      <h1 className="text-2xl font-bold mb-8">New Product</h1>
      <ProductForm />
    </div>
  );
}
