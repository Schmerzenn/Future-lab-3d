import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Container } from "@/components/ui";
import { ACCOUNT_PAGE_SIZE, accountPage } from "@/features/account/pagination";
import { requestDateFormatter, requestPriceFormatter } from "@/features/account/custom-requests";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Заказы из каталога" };
const statusLabels: Record<string, string> = { NEW: "Новый", CONFIRMED: "Подтверждён", IN_PRODUCTION: "В производстве", READY: "Готов", SHIPPED: "Отправлен", COMPLETED: "Завершён", CANCELLED: "Отменён" };

export default async function AccountOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Faccount%2Forders");
  const requestedPage = accountPage((await searchParams).page);
  const where = { userId: user.id };
  const total = await prisma.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ACCOUNT_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const orders = await prisma.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * ACCOUNT_PAGE_SIZE, take: ACCOUNT_PAGE_SIZE, include: { items: { select: { titleSnapshot: true, quantity: true } } } });
  return <main className="page-main pb-12"><Container size="xl" className="space-y-7">
    <Breadcrumbs items={[{ href: "/", label: "Главная" }, { href: "/account", label: "Профиль" }, { label: "Заказы из каталога" }]} />
    <div><h1 className="font-display text-4xl font-black">Заказы из каталога</h1><p className="mt-3 text-muted">Заказы, оформленные из вашего аккаунта.</p></div>
    {orders.length ? <div className="overflow-hidden rounded-3xl border border-line bg-surface">{orders.map((order) => <Link className="block border-b border-line p-5 transition hover:bg-surfaceMuted last:border-b-0" href={`/account/orders/${order.id}`} key={order.id}><div className="flex flex-wrap items-center justify-between gap-3"><strong>Заказ № {order.orderNumber}</strong><span>{statusLabels[order.status]}</span></div><p className="mt-2 text-sm text-muted">{requestDateFormatter.format(order.createdAt)} · {order.items.map((item) => `${item.titleSnapshot} × ${item.quantity}`).join(", ")}</p><p className="mt-2 font-bold">{requestPriceFormatter.format(Number(order.total))} →</p></Link>)}</div> : <p className="rounded-2xl bg-surfaceMuted p-6">Пока нет заказов, оформленных из этого аккаунта.</p>}
    <nav aria-label="Страницы заказов" className="flex gap-4">{page > 1 && <Link href={`/account/orders?page=${page - 1}`}>← Назад</Link>}{page < totalPages && <Link href={`/account/orders?page=${page + 1}`}>Далее →</Link>}</nav>
  </Container></main>;
}
