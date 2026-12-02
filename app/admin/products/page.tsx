import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { requireProductAdmin } from "@/features/admin/admin.auth";
import { AdminProductTable } from "@/features/admin/products/components/AdminProductTable";
import { getAdminProducts } from "@/features/admin/products/product.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Товары"
};

type AdminProductsPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  created: "Товар создан.",
  deleted: "Товар удален.",
  updated: "Товар обновлен."
};

export default async function AdminProductsPage({
  searchParams
}: AdminProductsPageProps) {
  await requireProductAdmin();

  const [resolvedSearchParams, products] = await Promise.all([
    searchParams,
    getAdminProducts()
  ]);
  const status = resolvedSearchParams?.status;
  const statusMessage = status ? statusMessages[status] : undefined;

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge>Товары</Badge>
          <h2 className="mt-3 font-display text-3xl font-black text-foreground">
            Товары каталога
          </h2>
        </div>
        <Link
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
          href="/admin/products/new"
        >
          Новый товар
        </Link>
      </Card>

      {statusMessage ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
          {statusMessage}
        </p>
      ) : null}

      <AdminProductTable products={products} />
    </div>
  );
}
