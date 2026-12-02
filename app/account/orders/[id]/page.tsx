import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/ui";
import { requestDateFormatter, requestPriceFormatter } from "@/features/account/custom-requests";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
const statusLabels: Record<string, string> = { NEW: "Новый", CONFIRMED: "Подтверждён", IN_PRODUCTION: "В производстве", READY: "Готов", SHIPPED: "Отправлен", COMPLETED: "Завершён", CANCELLED: "Отменён" };
export default async function AccountOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Faccount%2Forders");
  const order = await prisma.order.findFirst({ where: { id: (await params).id, userId: user.id }, include: { items: true } });
  if (!order) notFound();
  return <main className="page-main pb-12"><Container size="xl" className="space-y-6"><Link href="/account/orders">← Заказы из каталога</Link><h1 className="font-display text-4xl font-black">Заказ № {order.orderNumber}</h1><p>{requestDateFormatter.format(order.createdAt)} · Статус: {statusLabels[order.status]}</p><ul className="divide-y divide-line rounded-2xl border border-line bg-surface">{order.items.map((item) => <li className="p-5" key={item.id}><strong>{item.titleSnapshot} × {item.quantity}</strong><p className="text-sm text-muted">{[item.material, item.color, item.size].filter(Boolean).join(" · ")}</p><p>{requestPriceFormatter.format(Number(item.priceSnapshot) * item.quantity)}</p></li>)}</ul><p className="text-xl font-bold">Итого: {requestPriceFormatter.format(Number(order.total))}</p></Container></main>;
}
