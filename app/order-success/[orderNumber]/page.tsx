import type { OrderStatus } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Badge, Card, Container } from "@/components/ui";
import { getOrderSuccessByNumber } from "@/features/orders/order.service";
import { NotFoundError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type OrderSuccessPageProps = {
  params: Promise<{
    orderNumber: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CANCELLED: "Отменен",
  COMPLETED: "Завершен",
  CONFIRMED: "Подтвержден",
  IN_PRODUCTION: "В производстве",
  NEW: "Новый",
  READY: "Готов",
  SHIPPED: "Отправлен"
};

export async function generateMetadata({
  params
}: OrderSuccessPageProps): Promise<Metadata> {
  const { orderNumber } = await params;

  return {
    title: `Заказ ${orderNumber}`
  };
}

async function getOrderOrNotFound(orderNumber: string) {
  try {
    return await getOrderSuccessByNumber(orderNumber);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }

    throw error;
  }
}

export default async function OrderSuccessPage({
  params
}: OrderSuccessPageProps) {
  const { orderNumber } = await params;
  const order = await getOrderOrNotFound(orderNumber);

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container>
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { href: "/catalog", label: "Каталог" },
              { label: "Заказ оформлен" }
            ]}
          />

          <Card className="text-center">
            <Badge variant="success">Заказ создан</Badge>
            <h1 className="mt-5 font-display text-4xl font-black text-foreground sm:text-5xl">
              Спасибо за заказ
            </h1>
            <p className="mt-4 text-base leading-7 text-muted">
              Номер заказа:{" "}
              <span className="font-bold text-foreground">{order.orderNumber}</span>
            </p>
            <dl className="mx-auto mt-6 grid max-w-2xl gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-2xl bg-surfaceMuted p-4">
                <dt className="text-muted">Позиций</dt>
                <dd className="mt-1 font-display text-2xl font-black text-foreground">
                  {order.itemCount}
                </dd>
              </div>
              <div className="rounded-2xl bg-surfaceMuted p-4">
                <dt className="text-muted">Сумма</dt>
                <dd className="mt-1 font-display text-2xl font-black text-foreground">
                  {priceFormatter.format(order.total)}
                </dd>
              </div>
              <div className="rounded-2xl bg-surfaceMuted p-4">
                <dt className="text-muted">Статус</dt>
                <dd className="mt-1 font-display text-2xl font-black text-foreground">
                  {ORDER_STATUS_LABELS[order.status]}
                </dd>
              </div>
            </dl>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-6 text-muted">
              Менеджер свяжется с вами для подтверждения деталей.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
                href="/catalog"
              >
                Вернуться в каталог
              </Link>
              <Link
                className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-surface px-5 text-sm font-semibold text-foreground transition hover:-translate-y-0.5 hover:border-accent hover:text-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                href="/"
              >
                На главную
              </Link>
            </div>
          </Card>
        </div>
      </Container>
    </main>
  );
}
