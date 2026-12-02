import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";
import type { AdminOrderListItemDto } from "@/features/admin/orders/order.service";
import { ADMIN_DELIVERY_METHOD_LABELS } from "../order.constants";
import { AdminCrmSyncBadge, AdminOrderStatusBadge } from "./AdminOrderBadges";

type AdminOrderTableProps = {
  currentStatus?: OrderStatus;
  orders: AdminOrderListItemDto[];
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short"
});

const actionButtonClass =
  "inline-flex h-9 items-center justify-center rounded-full border border-foreground bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted";

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function getDeliveryLabel(value: string) {
  return ADMIN_DELIVERY_METHOD_LABELS[value] ?? value;
}

export function AdminOrderTable({
  currentStatus,
  orders
}: AdminOrderTableProps) {
  if (orders.length === 0) {
    return (
      <EmptyState
        action={
          currentStatus ? (
            <Link
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
              href="/admin/orders"
            >
              Показать все заказы
            </Link>
          ) : null
        }
        description={
          currentStatus
            ? "Заказов с выбранным статусом нет. Сбросьте фильтр или проверьте другой статус."
            : "После оформления заказа клиентом он появится здесь."
        }
        title="Заказов пока нет"
      />
    );
  }

  return (
    <Card className="p-0">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-surfaceMuted text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Заказ</th>
              <th className="px-5 py-4">Клиент</th>
              <th className="px-5 py-4">Доставка</th>
              <th className="px-5 py-4">Сумма</th>
              <th className="px-5 py-4">Статусы</th>
              <th className="px-5 py-4">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((order) => (
              <tr className="align-top" key={order.id}>
                <td className="px-5 py-4">
                  <Link
                    className="font-bold text-accentDark underline-offset-4 hover:underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="mt-1 text-sm text-muted">
                    {formatDate(order.createdAt)}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    Позиций: {order.itemCount}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-foreground">{order.customerName}</p>
                  <a
                    className="mt-1 block text-sm text-accentDark underline-offset-4 hover:underline"
                    href={`mailto:${order.customerEmail}`}
                  >
                    {order.customerEmail}
                  </a>
                  <a
                    className="mt-1 block text-sm text-muted underline-offset-4 hover:underline"
                    href={`tel:${order.customerPhone}`}
                  >
                    {order.customerPhone}
                  </a>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-foreground">
                    {getDeliveryLabel(order.deliveryMethod)}
                  </p>
                  {order.deliveryAddress ? (
                    <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                      {order.deliveryAddress}
                    </p>
                  ) : null}
                </td>
                <td className="px-5 py-4">
                  <p className="font-bold text-foreground">
                    {priceFormatter.format(order.total)}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Товары: {priceFormatter.format(order.subtotal)}
                  </p>
                </td>
                <td className="space-y-2 px-5 py-4">
                  <AdminOrderStatusBadge status={order.status} />
                  <AdminCrmSyncBadge status={order.crmSyncStatus} />
                </td>
                <td className="px-5 py-4">
                  <Link
                    className={actionButtonClass}
                    href={`/admin/orders/${order.id}`}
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
