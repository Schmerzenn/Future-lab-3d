import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Container } from "@/components/ui";
import { ClaimGuestRequests } from "@/features/account/components/ClaimGuestRequests";
import { ACCOUNT_PAGE_SIZE, accountPage } from "@/features/account/pagination";
import { requestDateFormatter, requestPriceFormatter, requestStatusLabels } from "@/features/account/custom-requests";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Мои заявки", description: "Статусы ваших заявок на 3D-печать." };

export default async function AccountRequestsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent("/account/requests")}`);
  const where = { userId: user.id };
  const total = await prisma.customModelRequest.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ACCOUNT_PAGE_SIZE));
  const page = Math.min(accountPage((await searchParams).page), totalPages);
  const requests = await prisma.customModelRequest.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * ACCOUNT_PAGE_SIZE, take: ACCOUNT_PAGE_SIZE });
  return (
    <main className="page-main pb-12"><Container size="xl" className="space-y-7">
      <Breadcrumbs items={[{ href: "/", label: "Главная" }, { href: "/account", label: "Профиль" }, { label: "Мои заявки" }]} />
      <div><p className="text-sm font-bold uppercase tracking-widest text-accentDark">Личный кабинет</p><h1 className="mt-2 font-display text-4xl font-black">Мои заявки</h1><p className="mt-3 text-muted">Здесь отображаются заявки, отправленные из вашего аккаунта и привязанные гостевые заявки.</p></div>
      <ClaimGuestRequests />
      {requests.length ? <div className="overflow-hidden rounded-3xl border border-line bg-surface">
        {requests.map((request) => <Link className="grid gap-3 border-b border-line p-5 transition hover:bg-surfaceMuted last:border-b-0 sm:grid-cols-[1fr_auto] sm:items-center" href={`/account/requests/${request.id}`} key={request.id}>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-3"><strong className="font-display text-lg">Заявка № {request.id.slice(0, 8)}</strong><span className="rounded-full bg-accentSoft px-3 py-1 text-xs font-bold text-accentDark">{requestStatusLabels[request.status]}</span></div><p className="mt-1 text-sm text-muted">{requestDateFormatter.format(request.createdAt)} · {request.fileName ?? "Модель по ссылке"} · {request.material ?? "Материал уточняется"} · {request.color ?? "Цвет уточняется"}</p><p className="mt-1 text-sm text-muted">Количество: {request.quantity} · Масштаб: {request.scalePercent ?? 100}% · Заполнение: {request.infillPercent ?? "—"}%</p></div>
          <span className="font-bold text-foreground">{request.preliminaryEstimateRub ? `≈ ${requestPriceFormatter.format(Number(request.preliminaryEstimateRub))}` : "Расчёт после проверки"} <span aria-hidden="true">→</span></span>
        </Link>)}
      </div> : <div className="rounded-3xl border border-line bg-surfaceMuted p-8"><h2 className="font-display text-2xl font-black">Пока нет заявок</h2><p className="mt-2 text-muted">Загрузите 3D-модель, чтобы отправить первую заявку.</p><Link className="mt-5 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-bold text-white" href="/custom-order">Загрузить модель</Link></div>}
      <nav aria-label="Страницы заявок" className="flex gap-4">{page > 1 && <Link href={`/account/requests?page=${page - 1}`}>← Назад</Link>}{page < totalPages && <Link href={`/account/requests?page=${page + 1}`}>Далее →</Link>}</nav>
      <p className="text-sm text-muted">Предварительная цена не является окончательной. Менеджер проверит модель и согласует стоимость.</p>
    </Container></main>
  );
}
