"use client";

import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Button, Container, EmptyState } from "@/components/ui";
import { clearCart, useCart } from "@/features/cart/cart.store";
import { CartItem } from "@/features/cart/components/CartItem";
import { CartSummary } from "@/features/cart/components/CartSummary";

export default function CartPage() {
  const cart = useCart();
  const hasItems = cart.items.length > 0;

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { label: "Корзина" }
            ]}
          />

          <section className="rounded-[2rem] border border-line bg-surface/80 p-6 shadow-soft sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
                  Товары перед оформлением
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                  Проверьте конфигурации 3D-печати, измените количество или
                  удалите лишние позиции перед оформлением заказа.
                </p>
              </div>
              {hasItems ? (
                <Button
                  className="border border-foreground bg-surface hover:border-[#605858] hover:text-[#605858]"
                  onClick={clearCart}
                  size="sm"
                  variant="ghost"
                >
                  Очистить корзину
                </Button>
              ) : null}
            </div>
          </section>

          {hasItems ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
              <section className="space-y-4" aria-label="Позиции корзины">
                {cart.items.map((item) => (
                  <CartItem item={item} key={item.id} />
                ))}
              </section>

              <CartSummary cart={cart} />
            </div>
          ) : (
            <EmptyState
              action={
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
                  href="/catalog"
                >
                  Перейти в каталог
                </Link>
              }
              description="Добавьте товар со страницы изделия: корзина сохранит материал, цвет, размер и количество."
              title="Корзина пока пустая"
            />
          )}
        </div>
      </Container>
    </main>
  );
}
