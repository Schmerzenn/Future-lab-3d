import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui";
import { AdminOrderStatusFilter } from "@/features/admin/orders/components/AdminOrderStatusFilter";
import { AdminOrderTable } from "@/features/admin/orders/components/AdminOrderTable";
import { getAdminOrders } from "@/features/admin/orders/order.service";
import { parseAdminOrderStatusFilter } from "@/features/admin/orders/order.validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Заказы"
};

type AdminOrdersPageProps = {
  searchParams?: Promise<{
    result?: string;
    status?: string;
  }>;
};

const resultMessages: Record<string, string> = {
  updated: "Статус заказа обновлен."
};

export default async function AdminOrdersPage({
  searchParams
}: AdminOrdersPageProps) {
  const resolvedSearchParams = await searchParams;
  const currentStatus = parseAdminOrderStatusFilter(
    resolvedSearchParams?.status
  );
  const orders = await getAdminOrders({
    status: currentStatus
  });
  const result = resolvedSearchParams?.result;
  const resultMessage = result ? resultMessages[result] : undefined;

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <div>
          <Badge>Заказы</Badge>
          <h2 className="mt-3 font-display text-3xl font-black text-foreground">
            Заказы клиентов
          </h2>
        </div>
        <AdminOrderStatusFilter currentStatus={currentStatus} />
      </Card>

      {resultMessage ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
          {resultMessage}
        </p>
      ) : null}

      <AdminOrderTable currentStatus={currentStatus} orders={orders} />
    </div>
  );
}
