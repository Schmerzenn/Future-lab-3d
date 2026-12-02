"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import type { CartState } from "@/features/cart/cart.types";
import {
  calculateCheckoutDelivery,
  type CheckoutDeliveryMethod
} from "@/features/orders/order.constants";

type CheckoutSummaryProps = {
  cart: CartState;
  deliveryMethod: CheckoutDeliveryMethod;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function CheckoutSummary({
  cart,
  deliveryMethod
}: CheckoutSummaryProps) {
  const deliveryPrice = calculateCheckoutDelivery(cart.subtotal, deliveryMethod);
  const total = cart.subtotal + deliveryPrice;

  return (
    <Card className="sticky top-28 space-y-5" variant="muted">
      <div>
        <h2 className="font-display text-2xl font-black text-foreground">
          Состав заказа
        </h2>
      </div>

      <div className="space-y-3">
        {cart.items.map((item) => (
          <div
            className="rounded-2xl border border-line bg-white/65 p-3"
            key={item.id}
          >
            <Link
              className="font-bold text-foreground transition hover:text-accentDark"
              href={`/product/${item.slug}`}
            >
              {item.title}
            </Link>
            <p className="mt-1 text-xs text-muted">
              {item.quantity} шт. · {item.options.material}, {item.options.color},{" "}
              {item.options.size}
            </p>
          </div>
        ))}
      </div>

      <dl className="space-y-4 border-t border-line pt-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Стоимость товаров</dt>
          <dd className="font-bold text-foreground">
            {priceFormatter.format(cart.subtotal)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Доставка</dt>
          <dd className="font-bold text-foreground">
            {deliveryPrice === 0
              ? "Бесплатно"
              : priceFormatter.format(deliveryPrice)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
          <dt className="font-display text-xl font-black text-foreground">
            Итого
          </dt>
          <dd className="font-display text-2xl font-black text-foreground">
            {priceFormatter.format(total)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
