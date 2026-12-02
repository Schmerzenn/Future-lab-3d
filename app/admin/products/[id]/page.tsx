import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { requireProductAdmin } from "@/features/admin/admin.auth";
import { getAdminCategories } from "@/features/admin/categories/category.service";
import { AdminProductDeleteButton } from "@/features/admin/products/components/AdminProductDeleteButton";
import { AdminProductForm } from "@/features/admin/products/components/AdminProductForm";
import { findAdminProductById } from "@/features/admin/products/product.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type EditAdminProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({
  params
}: EditAdminProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await findAdminProductById(id);

  return {
    title: product ? `Товар: ${product.title}` : "Товар не найден"
  };
}

export default async function EditAdminProductPage({
  params
}: EditAdminProductPageProps) {
  await requireProductAdmin();

  const { id } = await params;
  const [product, categories] = await Promise.all([
    findAdminProductById(id),
    getAdminCategories()
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/products"
      >
        Назад к товарам
      </Link>
      <AdminProductForm categories={categories} mode="edit" product={product} />
      <Card variant="outline">
        <h2 className="font-display text-2xl font-black text-foreground">
          Удаление товара
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Товар нельзя удалить, если он уже участвует в заказах. Для таких
          случаев снимите публикацию, чтобы скрыть карточку из каталога.
        </p>
        <div className="mt-4">
          <AdminProductDeleteButton
            orderItemCount={product.orderItemCount}
            productId={product.id}
            productTitle={product.title}
          />
        </div>
      </Card>
    </div>
  );
}
