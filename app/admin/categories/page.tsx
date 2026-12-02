import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { AdminCategoryTable } from "@/features/admin/categories/components/AdminCategoryTable";
import { getAdminCategories } from "@/features/admin/categories/category.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Категории"
};

type AdminCategoriesPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  created: "Категория создана.",
  deleted: "Категория удалена.",
  updated: "Категория обновлена."
};

export default async function AdminCategoriesPage({
  searchParams
}: AdminCategoriesPageProps) {
  const [resolvedSearchParams, categories] = await Promise.all([
    searchParams,
    getAdminCategories()
  ]);
  const status = resolvedSearchParams?.status;
  const statusMessage = status ? statusMessages[status] : undefined;

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge>Categories</Badge>
          <h2 className="mt-3 font-display text-3xl font-black text-foreground">
            Категории каталога
          </h2>
        </div>
        <Link
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
          href="/admin/categories/new"
        >
          Новая категория
        </Link>
      </Card>

      {statusMessage ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
          {statusMessage}
        </p>
      ) : null}

      <AdminCategoryTable categories={categories} />
    </div>
  );
}
