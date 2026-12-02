import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import {
  AdminCrmSyncBadge,
  AdminOrderStatusBadge,
  AdminPaymentStatusBadge
} from "@/features/admin/orders/components/AdminOrderBadges";
import { AdminOrderItemsTable } from "@/features/admin/orders/components/AdminOrderItemsTable";
import {
  ADMIN_CRM_SYNC_STATUS_LABELS,
  ADMIN_DELIVERY_METHOD_LABELS,
  ADMIN_PAYMENT_METHOD_LABELS,
  ADMIN_PAYMENT_STATUS_LABELS
} from "@/features/admin/orders/order.constants";
import { findAdminOrderById } from "@/features/admin/orders/order.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminOrderDetailsPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short"
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function getDeliveryLabel(value: string) {
  return ADMIN_DELIVERY_METHOD_LABELS[value] ?? value;
}

export async function generateMetadata({
  params
}: AdminOrderDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const order = await findAdminOrderById(id);

  return {
    title: order ? `Заказ ${order.orderNumber}` : "Заказ не найден"
  };
}

export default async function AdminOrderDetailsPage({
  params
}: AdminOrderDetailsPageProps) {
  const { id } = await params;
  const order = await findAdminOrderById(id);

  if (!order) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/orders"
      >
        Назад к заказам
      </Link>

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
              Заказ от {formatDate(order.createdAt)}
            </p>
            <h1 className="mt-2 font-display text-3xl font-black text-foreground">
              {order.orderNumber}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <AdminOrderStatusBadge status={order.status} />
            <AdminCrmSyncBadge status={order.crmSyncStatus} />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-2xl font-black text-foreground">
                Клиент
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-muted">Имя</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {order.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Email</dt>
                  <dd className="mt-1">
                    <a
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`mailto:${order.customerEmail}`}
                    >
                      {order.customerEmail}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Телефон</dt>
                  <dd className="mt-1">
                    <a
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`tel:${order.customerPhone}`}
                    >
                      {order.customerPhone}
                    </a>
                  </dd>
                </div>
                {order.user ? (
                  <div>
                    <dt className="text-muted">Аккаунт</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {order.user.name ?? order.user.email ?? "Пользователь"}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </Card>

            <Card>
              <h2 className="font-display text-2xl font-black text-foreground">
                Доставка
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-muted">Способ</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {getDeliveryLabel(order.deliveryMethod)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Адрес</dt>
                  <dd className="mt-1 font-semibold leading-6 text-foreground">
                    {order.deliveryAddress ?? "Адрес не указан"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Комментарий</dt>
                  <dd className="mt-1 leading-6 text-foreground">
                    {order.comment ?? "Комментария нет"}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>

          <AdminOrderItemsTable items={order.items} />
        </div>

        <aside className="space-y-5">
          <Card>
            <h2 className="font-display text-2xl font-black text-foreground">
              Оплата и суммы
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Статус оплаты</dt>
                <dd>
                  <AdminPaymentStatusBadge status={order.paymentStatus} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Способ оплаты</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {ADMIN_PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Товары</dt>
                <dd className="font-semibold text-foreground">
                  {priceFormatter.format(order.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Доставка</dt>
                <dd className="font-semibold text-foreground">
                  {priceFormatter.format(order.deliveryPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
                <dt className="font-bold text-foreground">Итого</dt>
                <dd className="font-display text-2xl font-black text-foreground">
                  {priceFormatter.format(order.total)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card variant="muted">
            <h2 className="font-display text-2xl font-black text-foreground">
              ПринтЛаб
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Синхронизация</dt>
                <dd className="mt-1">
                  <AdminCrmSyncBadge status={order.crmSyncStatus} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Описание</dt>
                <dd className="mt-1 leading-6 text-foreground">
                  {ADMIN_CRM_SYNC_STATUS_LABELS[order.crmSyncStatus]}
                </dd>
              </div>
              {order.crmExternalId ? (
                <div>
                  <dt className="text-muted">ID в ПринтЛаб</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {order.crmExternalId}
                  </dd>
                </div>
              ) : null}
              {order.crmSyncError ? (
                <div>
                  <dt className="text-muted">Ошибка ПринтЛаб</dt>
                  <dd className="mt-1 leading-6 text-red-700">
                    {order.crmSyncError}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
