import Link from "next/link";
import { Badge, Card, EmptyState } from "@/components/ui";
import type { AdminCategoryDto } from "@/features/admin/categories/category.service";
import { AdminCategoryDeleteButton } from "./AdminCategoryDeleteButton";

type AdminCategoryTableProps = {
  categories: AdminCategoryDto[];
};

const actionButtonClass =
  "inline-flex h-9 items-center justify-center rounded-full border border-foreground bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted";

export function AdminCategoryTable({ categories }: AdminCategoryTableProps) {
  if (categories.length === 0) {
    return (
      <EmptyState
        action={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
            href="/admin/categories/new"
          >
            Создать категорию
          </Link>
        }
        description="Создайте первую категорию, чтобы товары можно было группировать в публичном каталоге."
        title="Категорий пока нет"
      />
    );
  }

  return (
    <Card className="p-0">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-surfaceMuted text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Категория</th>
              <th className="px-5 py-4">Slug</th>
              <th className="px-5 py-4">Товары</th>
              <th className="px-5 py-4">SEO</th>
              <th className="px-5 py-4">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {categories.map((category) => (
              <tr className="align-top" key={category.id}>
                <td className="px-5 py-4">
                  <p className="font-bold text-foreground">{category.name}</p>
                  <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                    {category.description ?? "Описание не заполнено"}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <Link
                    className="font-semibold text-accentDark underline-offset-4 hover:underline"
                    href={`/catalog/${category.slug}`}
                  >
                    /catalog/{category.slug}
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <Badge
                    variant={category.productCount > 0 ? "neutral" : "success"}
                  >
                    {category.productCount}
                  </Badge>
                </td>
                <td className="px-5 py-4">
                  <p className="max-w-xs text-sm leading-6 text-muted">
                    {category.seoTitle || category.seoDescription
                      ? category.seoTitle ?? category.seoDescription
                      : "SEO-поля не заполнены"}
                  </p>
                </td>
                <td className="space-y-3 px-5 py-4">
                  <Link
                    className={actionButtonClass}
                    href={`/admin/categories/${category.id}`}
                  >
                    Редактировать
                  </Link>
                  <AdminCategoryDeleteButton
                    categoryId={category.id}
                    categoryName={category.name}
                    productCount={category.productCount}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
