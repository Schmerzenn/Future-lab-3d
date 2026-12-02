import type { CustomRequestStatus } from "@prisma/client";
import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";
import type { AdminCustomOrderListItemDto } from "@/features/admin/custom-orders/custom-order.service";
import {
  AdminCustomOrderCrmBadge,
  AdminCustomOrderStatusBadge
} from "./AdminCustomOrderBadges";

type AdminCustomOrderTableProps = {
  currentStatus?: CustomRequestStatus;
  requests: AdminCustomOrderListItemDto[];
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short"
});

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

const actionButtonClass =
  "inline-flex h-9 items-center justify-center rounded-full border border-foreground bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted";

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

export function AdminCustomOrderTable({
  currentStatus,
  requests
}: AdminCustomOrderTableProps) {
  if (requests.length === 0) {
    return (
      <EmptyState
        action={
          currentStatus ? (
            <Link
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
              href="/admin/custom-orders"
            >
              Показать все заявки
            </Link>
          ) : null
        }
        description={
          currentStatus
            ? "Заявок с выбранным статусом нет. Сбросьте фильтр или проверьте другой статус."
            : "После отправки формы кастомной печати заявка появится здесь."
        }
        title="Кастомных заявок пока нет"
      />
    );
  }

  return (
    <Card className="p-0">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-surfaceMuted text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Заявка</th>
              <th className="px-5 py-4">Клиент</th>
              <th className="px-5 py-4">Параметры</th>
              <th className="px-5 py-4">Файл</th>
              <th className="px-5 py-4">Статусы</th>
              <th className="px-5 py-4">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {requests.map((request) => (
              <tr className="align-top" key={request.id}>
                <td className="px-5 py-4">
                  <Link
                    className="font-bold text-accentDark underline-offset-4 hover:underline"
                    href={`/admin/custom-orders/${request.id}`}
                  >
                    #{request.id.slice(0, 8)}
                  </Link>
                  <p className="mt-1 text-sm text-muted">
                    {formatDate(request.createdAt)}
                  </p>
                  {request.estimatedPrice ? (
                    <p className="mt-2 font-semibold text-foreground">
                      {priceFormatter.format(request.estimatedPrice)}
                    </p>
                  ) : null}
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-foreground">
                    {request.customerName}
                  </p>
                  <a
                    className="mt-1 block text-sm text-accentDark underline-offset-4 hover:underline"
                    href={`mailto:${request.customerEmail}`}
                  >
                    {request.customerEmail}
                  </a>
                  <a
                    className="mt-1 block text-sm text-muted underline-offset-4 hover:underline"
                    href={`tel:${request.customerPhone}`}
                  >
                    {request.customerPhone}
                  </a>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-foreground">
                    {request.material ?? "Материал не указан"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Цвет: {request.color ?? "не указан"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Количество: {request.quantity}
                  </p>
                </td>
                <td className="px-5 py-4">
                  {request.fileUrl ? (
                    <a
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={request.fileUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {request.fileName ?? "Открыть файл"}
                    </a>
                  ) : (
                    <span className="text-muted">Файл не указан</span>
                  )}
                </td>
                <td className="space-y-2 px-5 py-4">
                  <AdminCustomOrderStatusBadge status={request.status} />
                  <AdminCustomOrderCrmBadge status={request.crmSyncStatus} />
                </td>
                <td className="px-5 py-4">
                  <Link
                    className={actionButtonClass}
                    href={`/admin/custom-orders/${request.id}`}
                  >
                    Открыть
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
