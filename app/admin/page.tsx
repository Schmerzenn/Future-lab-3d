import type { Metadata } from "next";
import { AdminStatCard } from "@/features/admin/components/AdminStatCard";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Админка"
};

async function getDashboardMetrics() {
  const [products, orders, categories, customRequests] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.category.count(),
    prisma.customModelRequest.count()
  ]);

  return {
    categories,
    customRequests,
    orders,
    products
  };
}

export default async function AdminPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-5">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          helper="Все карточки изделий в базе."
          label="Товары"
          marker="Т"
          value={metrics.products}
        />
        <AdminStatCard
          helper="Публичные разделы каталога."
          label="Категории"
          marker="К"
          tone="neutral"
          value={metrics.categories}
        />
        <AdminStatCard
          helper="Оформленные покупки клиентов."
          label="Заказы"
          marker="З"
          tone="success"
          value={metrics.orders}
        />
        <AdminStatCard
          helper="Заявки на индивидуальную 3D-печать."
          label="Заявки"
          marker="З"
          tone="warning"
          value={metrics.customRequests}
        />
      </section>
    </div>
  );
}
