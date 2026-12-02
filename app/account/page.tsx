import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Card, Container } from "@/components/ui";
import { AccountProfileSummary } from "@/features/account/components/AccountProfileSummary";
import { getAccountProfile } from "@/features/account/account.service";
import { getCurrentUser } from "@/lib/auth";
import { NotFoundError } from "@/lib/errors";
import { canAccessAdmin, getUserRoleLabel } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Профиль",
  description: "Личный кабинет покупателя Лаборатории будущего."
};

export default async function AccountPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/account")}`);
  }

  const profile = await getAccountProfile(user.id).catch((error: unknown) => {
    if (error instanceof NotFoundError) {
      redirect(`/login?callbackUrl=${encodeURIComponent("/account")}`);
    }

    throw error;
  });

  const actions =
    canAccessAdmin(user.role)
      ? [
          {
            description: "Состав, стоимость и статусы покупок из каталога.",
            href: "/account/orders",
            title: "Заказы из каталога"
          },
          {
            description: "Статусы и параметры ваших заявок на 3D-печать.",
            href: "/account/requests",
            title: "Заявки на 3D-печать"
          },
          {
            description: "Управление товарами, категориями, заказами и заявками.",
            href: "/admin",
            title: "Панель админки"
          }
        ]
      : [
          {
            description: "Состав, стоимость и статусы покупок из каталога.",
            href: "/account/orders",
            title: "Заказы из каталога"
          },
          {
            description: "Статусы и параметры ваших заявок на 3D-печать.",
            href: "/account/requests",
            title: "Заявки на 3D-печать"
          },
          {
            description: "Сохраненные товары, к которым можно быстро вернуться.",
            href: "/wishlist",
            title: "Избранное"
          },
          {
            description: "Товары, подготовленные к оформлению заказа.",
            href: "/cart",
            title: "Корзина"
          }
        ];

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { label: "Профиль" }
            ]}
          />

          <AccountProfileSummary
            initialProfile={profile}
            roleLabel={getUserRoleLabel(profile.role)}
          />

          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {actions.map((action) => (
              <Link href={action.href} key={action.href}>
                <Card interactive className="h-full">
                  <h2 className="font-display text-2xl font-black text-foreground">
                    {action.title}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-muted">
                    {action.description}
                  </p>
                </Card>
              </Link>
            ))}
          </section>
        </div>
      </Container>
    </main>
  );
}
