"use client";

import Link from "next/link";
import { Button, Card } from "@/components/ui";
import type { CartState } from "@/features/cart/cart.types";

type CartSummaryProps = {
  cart: CartState;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function CartSummary({ cart }: CartSummaryProps) {
  const isEmpty = cart.items.length === 0;

  return (
    <Card className="sticky top-28 space-y-5" variant="muted">
      <div>
        <h2 className="font-display text-2xl font-black text-foreground">
          Итоги корзины
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Доставка рассчитана предварительно. Финальные детали можно уточнить при
          оформлении заказа.
        </p>
      </div>

      <dl className="space-y-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Товаров</dt>
          <dd className="font-bold text-foreground">{cart.totalQuantity}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Стоимость товаров</dt>
          <dd className="font-bold text-foreground">
            {priceFormatter.format(cart.subtotal)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Доставка</dt>
          <dd className="font-bold text-foreground">
            {cart.deliveryEstimate === 0
              ? "Бесплатно"
              : priceFormatter.format(cart.deliveryEstimate)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
          <dt className="font-display text-xl font-black text-foreground">
            Итого
          </dt>
          <dd className="font-display text-2xl font-black text-foreground">
            {priceFormatter.format(cart.total)}
          </dd>
        </div>
      </dl>

      {isEmpty ? (
        <Button disabled fullWidth size="lg">
          Оформить заказ
        </Button>
      ) : (
        <Link
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-accent px-6 text-base font-semibold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
          href="/checkout"
        >
          Оформить заказ
        </Link>
      )}
    </Card>
  );
}
