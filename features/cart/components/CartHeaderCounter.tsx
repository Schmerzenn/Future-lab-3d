"use client";

import Link from "next/link";
import { useCart } from "@/features/cart/cart.store";

function CartIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M6 6h15l-1.6 8.4a2 2 0 0 1-2 1.6H8.3a2 2 0 0 1-2-1.7L5 3H2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M9 20.5h.01M17 20.5h.01"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
    </svg>
  );
}

export function CartHeaderCounter() {
  const { totalQuantity } = useCart();

  return (
    <Link
      aria-label={`Корзина, товаров: ${totalQuantity}`}
      className="group relative inline-flex size-6 items-center justify-center text-foreground transition hover:opacity-65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      href="/cart"
      title="Корзина"
    >
      <CartIcon />
      <span
        className="absolute -right-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 py-0.5 text-[11px] font-black leading-none text-white ring-2 ring-surface"
        suppressHydrationWarning
      >
        {totalQuantity}
      </span>
    </Link>
  );
}
