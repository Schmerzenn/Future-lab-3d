import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { AdminCategoryDeleteButton } from "@/features/admin/categories/components/AdminCategoryDeleteButton";
import { AdminCategoryForm } from "@/features/admin/categories/components/AdminCategoryForm";
import { findAdminCategoryById } from "@/features/admin/categories/category.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type EditAdminCategoryPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({
  params
}: EditAdminCategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const category = await findAdminCategoryById(id);

  return {
    title: category ? `Категория: ${category.name}` : "Категория не найдена"
  };
}

export default async function EditAdminCategoryPage({
  params
}: EditAdminCategoryPageProps) {
  const { id } = await params;
  const category = await findAdminCategoryById(id);

  if (!category) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/categories"
      >
        Назад к категориям
      </Link>
      <AdminCategoryForm category={category} mode="edit" />
      <Card variant="outline">
        <h2 className="font-display text-2xl font-black text-foreground">
          Удаление категории
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Категорию можно удалить только если в ней нет товаров.
        </p>
        <div className="mt-4">
          <AdminCategoryDeleteButton
            categoryId={category.id}
            categoryName={category.name}
            productCount={category.productCount}
          />
        </div>
      </Card>
    </div>
  );
}
