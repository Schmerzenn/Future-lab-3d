import type { Metadata } from "next";
import Link from "next/link";
import { requireProductAdmin } from "@/features/admin/admin.auth";
import { AdminProductForm } from "@/features/admin/products/components/AdminProductForm";
import { getAdminCategories } from "@/features/admin/categories/category.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Новый товар"
};

export default async function NewAdminProductPage() {
  await requireProductAdmin();

  const categories = await getAdminCategories();

  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/products"
      >
        Назад к товарам
      </Link>
      <AdminProductForm categories={categories} mode="create" />
    </div>
  );
}
