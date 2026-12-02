"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/ui";
import { useCart } from "@/features/cart/cart.store";
import type { CheckoutDeliveryMethod } from "@/features/orders/order.constants";
import { CheckoutForm } from "./CheckoutForm";
import { CheckoutSummary } from "./CheckoutSummary";

export function CheckoutPageClient() {
  const cart = useCart();
  const [deliveryMethod, setDeliveryMethod] =
    useState<CheckoutDeliveryMethod>("COURIER");

  if (cart.items.length === 0) {
    return (
      <EmptyState
        action={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
            href="/catalog"
          >
            Вернуться в каталог
          </Link>
        }
        description="Оформление доступно после добавления товаров в корзину."
        title="Корзина пустая"
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <CheckoutForm
        cart={cart}
        deliveryMethod={deliveryMethod}
        onDeliveryMethodChange={setDeliveryMethod}
      />
      <CheckoutSummary cart={cart} deliveryMethod={deliveryMethod} />
    </div>
  );
}
