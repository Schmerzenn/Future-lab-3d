import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import {
  AdminCustomOrderCrmBadge,
  AdminCustomOrderStatusBadge
} from "@/features/admin/custom-orders/components/AdminCustomOrderBadges";
import {
  ADMIN_CUSTOM_REQUEST_CRM_STATUS_LABELS,
  ADMIN_CUSTOM_REQUEST_STATUS_LABELS
} from "@/features/admin/custom-orders/custom-order.constants";
import { findAdminCustomOrderById } from "@/features/admin/custom-orders/custom-order.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminCustomOrderDetailsPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short"
});

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

export async function generateMetadata({
  params
}: AdminCustomOrderDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const request = await findAdminCustomOrderById(id);

  return {
    title: request
      ? `Кастомная заявка ${request.id.slice(0, 8)}`
      : "Кастомная заявка не найдена"
  };
}

export default async function AdminCustomOrderDetailsPage({
  params
}: AdminCustomOrderDetailsPageProps) {
  const { id } = await params;
  const request = await findAdminCustomOrderById(id);

  if (!request) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/custom-orders"
      >
        Назад к кастомным заявкам
      </Link>

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
              Заявка от {formatDate(request.createdAt)}
            </p>
            <h1 className="mt-2 font-display text-3xl font-black text-foreground">
              #{request.id.slice(0, 8)}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <AdminCustomOrderStatusBadge status={request.status} />
            <AdminCustomOrderCrmBadge status={request.crmSyncStatus} />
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
                    {request.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Email</dt>
                  <dd className="mt-1">
                    <a
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`mailto:${request.customerEmail}`}
                    >
                      {request.customerEmail}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Телефон</dt>
                  <dd className="mt-1">
                    <a
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`tel:${request.customerPhone}`}
                    >
                      {request.customerPhone}
                    </a>
                  </dd>
                </div>
              </dl>
            </Card>

            <Card>
              <h2 className="font-display text-2xl font-black text-foreground">
                Параметры печати
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-muted">Материал</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {request.material ?? "Не указан"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Цвет</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {request.color ?? "Не указан"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Количество</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {request.quantity}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Заполнение</dt>
                  <dd className="mt-1 font-semibold text-foreground">{request.infillPercent == null ? "Не указано" : `${request.infillPercent}%`}</dd>
                </div>
                <div>
                  <dt className="text-muted">Масштаб</dt>
                  <dd className="mt-1 font-semibold text-foreground">{request.scalePercent == null ? "Не указан" : `${request.scalePercent}%`}</dd>
                </div>
                <div>
                  <dt className="text-muted">Единицы исходной модели</dt>
                  <dd className="mt-1 font-semibold text-foreground">{request.modelUnit === "cm" ? "Сантиметры" : request.modelUnit === "in" ? "Дюймы" : "Миллиметры (допущение)"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Комментарий</dt>
                  <dd className="mt-1 leading-6 text-foreground">
                    {request.comment ?? "Комментария нет"}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-2xl font-black text-foreground">
              Файл модели
            </h2>
            {request.fileStorageKey || request.fileUrl ? (
              <div className="mt-4 rounded-2xl border border-line bg-surfaceMuted p-4">
                <p className="text-sm text-muted">Файл или внешняя ссылка</p>
                <a
                  className="mt-2 inline-flex font-semibold text-accentDark underline-offset-4 hover:underline"
                  href={request.fileStorageKey ? `/api/admin/custom-orders/${request.id}/model` : request.fileUrl ?? "#"}
                  rel="noreferrer"
                  target="_blank"
                >
                  {request.fileName ?? request.fileUrl ?? "Скачать модель"}
                </a>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">Файл не указан.</p>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <h2 className="font-display text-2xl font-black text-foreground">
              Статус и расчет
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Текущий статус</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {ADMIN_CUSTOM_REQUEST_STATUS_LABELS[request.status]}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Предварительная оценка</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {request.preliminaryEstimateRub == null ? "Не рассчитана" : `${priceFormatter.format(request.preliminaryEstimateRub)} · ${request.preliminaryEstimateStatus === "UNCONFIRMED" ? "Не подтверждена" : "Статус неизвестен"}`}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Расчетная стоимость</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {request.estimatedPrice
                    ? priceFormatter.format(request.estimatedPrice)
                    : "Не рассчитана"}
                </dd>
              </div>
              {request.linkedOrder ? (
                <div>
                  <dt className="text-muted">Связанный заказ</dt>
                  <dd className="mt-1">
                    <Link
                      className="font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`/admin/orders/${request.linkedOrder.id}`}
                    >
                      {request.linkedOrder.orderNumber}
                    </Link>
                  </dd>
                </div>
              ) : null}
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
                  <AdminCustomOrderCrmBadge status={request.crmSyncStatus} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Описание</dt>
                <dd className="mt-1 leading-6 text-foreground">
                  {ADMIN_CUSTOM_REQUEST_CRM_STATUS_LABELS[request.crmSyncStatus]}
                </dd>
              </div>
              {request.crmExternalId ? (
                <div>
                  <dt className="text-muted">ID в ПринтЛаб</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {request.crmExternalId}
                  </dd>
                </div>
              ) : null}
              {request.crmSyncError ? (
                <div>
                  <dt className="text-muted">Ошибка ПринтЛаб</dt>
                  <dd className="mt-1 leading-6 text-red-700">
                    {request.crmSyncError}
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
