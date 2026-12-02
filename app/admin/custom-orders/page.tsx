import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui";
import { AdminCustomOrderStatusFilter } from "@/features/admin/custom-orders/components/AdminCustomOrderStatusFilter";
import { AdminCustomOrderTable } from "@/features/admin/custom-orders/components/AdminCustomOrderTable";
import { getAdminCustomOrders } from "@/features/admin/custom-orders/custom-order.service";
import { parseAdminCustomOrderStatusFilter } from "@/features/admin/custom-orders/custom-order.validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Кастомные заявки"
};

type AdminCustomOrdersPageProps = {
  searchParams?: Promise<{
    result?: string;
    status?: string;
  }>;
};

const resultMessages: Record<string, string> = {
  updated: "Статус заявки обновлен."
};

export default async function AdminCustomOrdersPage({
  searchParams
}: AdminCustomOrdersPageProps) {
  const resolvedSearchParams = await searchParams;
  const currentStatus = parseAdminCustomOrderStatusFilter(
    resolvedSearchParams?.status
  );
  const requests = await getAdminCustomOrders({
    status: currentStatus
  });
  const result = resolvedSearchParams?.result;
  const resultMessage = result ? resultMessages[result] : undefined;

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <div>
          <Badge>Кастомные заявки</Badge>
          <h2 className="mt-3 font-display text-3xl font-black text-foreground">
            Кастомные заявки 3D-печати
          </h2>
        </div>
        <AdminCustomOrderStatusFilter currentStatus={currentStatus} />
      </Card>

      {resultMessage ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
          {resultMessage}
        </p>
      ) : null}

      <AdminCustomOrderTable currentStatus={currentStatus} requests={requests} />
    </div>
  );
}
