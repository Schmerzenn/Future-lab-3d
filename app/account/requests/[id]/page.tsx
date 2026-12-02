import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Container } from "@/components/ui";
import { requestDateFormatter, requestPriceFormatter, requestStatusLabels } from "@/features/account/custom-requests";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Детали заявки" };

export default async function AccountRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent("/account/requests")}`);
  const { id } = await params;
  const request = await prisma.customModelRequest.findFirst({ where: { id, userId: user.id } });
  if (!request) notFound();
  const rows = [
    ["Дата", requestDateFormatter.format(request.createdAt)],
    ["Статус", requestStatusLabels[request.status]],
    ["Файл", request.fileName ?? "Модель по ссылке"],
    ["Материал", request.material ?? "Уточняется"],
    ["Цвет", request.color ?? "Уточняется"],
    ["Количество", String(request.quantity)],
    ["Масштаб", `${request.scalePercent ?? 100}%`],
    ["Единицы исходной модели", request.modelUnit === "cm" ? "Сантиметры" : request.modelUnit === "in" ? "Дюймы" : "Миллиметры (допущение)"],
    ["Заполнение", request.infillPercent === null ? "Уточняется" : `${request.infillPercent}%`],
    ["Предварительная стоимость", request.preliminaryEstimateRub ? requestPriceFormatter.format(Number(request.preliminaryEstimateRub)) : "После проверки модели"]
  ];
  return <main className="page-main pb-12"><Container size="xl" className="space-y-7"><Breadcrumbs items={[{ href: "/", label: "Главная" }, { href: "/account", label: "Профиль" }, { href: "/account/requests", label: "Мои заявки" }, { label: `№ ${id.slice(0, 8)}` }]} /><div><p className="text-sm font-bold uppercase tracking-widest text-accentDark">Индивидуальная 3D-печать</p><h1 className="mt-2 font-display text-4xl font-black">Заявка № {id.slice(0, 8)}</h1></div><dl className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">{rows.map(([label, value]) => <div className="bg-surface p-5" key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-semibold text-foreground">{value}</dd></div>)}</dl><p className="text-sm text-muted">Окончательную стоимость и срок сообщит менеджер после проверки модели.</p><Link className="inline-flex rounded-full border border-line px-5 py-3 text-sm font-bold" href="/account/requests">← Все заявки</Link></Container></main>;
}
