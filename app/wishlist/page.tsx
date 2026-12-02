import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Card, Container } from "@/components/ui";
import { ProductGrid } from "@/features/catalog/components/ProductGrid";
import { getWishlistProducts } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Избранное",
  description: "Сохраненные товары авторизованного пользователя."
};

function GuestWishlistPrompt() {
  return (
    <Card className="text-center">
      <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
        Войдите, чтобы сохранять товары
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-muted sm:text-base">
        Избранное доступно после входа: список привязан к аккаунту и одинаково
        работает на разных устройствах.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
          href="/login"
        >
          Войти
        </Link>
        <Link
          className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-surface px-5 text-sm font-bold text-foreground transition hover:-translate-y-0.5 hover:border-accent hover:text-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          href="/register"
        >
          Создать аккаунт
        </Link>
      </div>
    </Card>
  );
}

export default async function WishlistPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="page-main pb-10 sm:pb-14">
        <Container size="xl">
          <div className="page-content-stack">
            <Breadcrumbs
              items={[
                { href: "/", label: "Главная" },
                { label: "Избранное" }
              ]}
            />
            <GuestWishlistPrompt />
          </div>
        </Container>
      </main>
    );
  }

  const products = await getWishlistProducts(user.id);
  const wishlistedProductIds = products.map((product) => product.id);

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { label: "Избранное" }
            ]}
          />

          <section className="rounded-[2rem] border border-line bg-surface/80 p-6 shadow-soft sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
                  Избранные товары
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                  Повторное нажатие на кнопку избранного удаляет товар из
                  списка.
                </p>
              </div>
              <p className="text-sm font-bold text-muted">
                Сохранено: {products.length}
              </p>
            </div>
          </section>

          <ProductGrid
            emptyActionHref="/catalog"
            emptyActionLabel="Перейти в каталог"
            emptyDescription="Добавьте первый товар в избранное из каталога или со страницы товара."
            emptyTitle="В избранном пока пусто"
            isAuthenticated
            products={products}
            refreshWishlistOnToggle
            wishlistedProductIds={wishlistedProductIds}
          />
        </div>
      </Container>
    </main>
  );
}
