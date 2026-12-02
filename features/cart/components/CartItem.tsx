"use client";

import Image from "next/image";
import Link from "next/link";
import { removeCartItem } from "@/features/cart/cart.store";
import type { CartItem as CartLineItem } from "@/features/cart/cart.types";
import { CartQuantityControl } from "./CartQuantityControl";

type CartItemProps = {
  item: CartLineItem;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function CartItem({ item }: CartItemProps) {
  const lineTotal = item.price * item.quantity;

  return (
    <article className="grid gap-4 rounded-[2rem] border border-line bg-surface p-4 shadow-soft sm:grid-cols-[140px_1fr] sm:p-5">
      <Link
        className="relative min-h-40 overflow-hidden rounded-3xl border border-line bg-surfaceMuted sm:min-h-36"
        href={`/product/${item.slug}`}
      >
        <Image
          alt={item.title}
          className="object-contain p-4"
          fill
          sizes="(min-width: 640px) 140px, 100vw"
          src={item.image}
        />
      </Link>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              className="font-display text-2xl font-black text-foreground transition hover:text-accentDark"
              href={`/product/${item.slug}`}
            >
              {item.title}
            </Link>
            <p className="mt-2 text-sm font-semibold text-muted">
              {priceFormatter.format(item.price)} за изделие
            </p>
          </div>

          <button
            className="w-fit rounded-full border border-foreground px-4 py-2 text-sm font-bold text-foreground transition hover:border-[#605858] hover:text-[#605858] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            onClick={() => removeCartItem(item.id)}
            type="button"
          >
            Удалить
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-bold text-muted">
          <span className="rounded-full bg-accentSoft px-3 py-1 text-accentDark">
            Материал: {item.options.material}
          </span>
          <span className="rounded-full bg-surfaceMuted px-3 py-1">
            Цвет: {item.options.color}
          </span>
          <span className="rounded-full bg-surfaceMuted px-3 py-1">
            Размер: {item.options.size}
          </span>
        </div>

        <div className="flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <CartQuantityControl itemId={item.id} quantity={item.quantity} />
          <div className="text-left sm:text-right">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Итого за позицию
            </p>
            <p className="mt-1 font-display text-2xl font-black text-foreground">
              {priceFormatter.format(lineTotal)}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
