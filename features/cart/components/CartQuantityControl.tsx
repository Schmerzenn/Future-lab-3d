"use client";

import { updateCartItemQuantity } from "@/features/cart/cart.store";

type CartQuantityControlProps = {
  itemId: string;
  quantity: number;
};

export function CartQuantityControl({
  itemId,
  quantity
}: CartQuantityControlProps) {
  function decrementQuantity() {
    updateCartItemQuantity(itemId, Math.max(1, quantity - 1));
  }

  function incrementQuantity() {
    updateCartItemQuantity(itemId, quantity + 1);
  }

  return (
    <div className="flex w-fit items-center rounded-full border border-line bg-white/70 p-1">
      <button
        aria-label="Уменьшить количество"
        className="grid size-10 place-items-center rounded-full text-lg font-black text-foreground transition hover:bg-accentSoft hover:text-accentDark disabled:pointer-events-none disabled:opacity-40"
        disabled={quantity <= 1}
        onClick={decrementQuantity}
        type="button"
      >
        -
      </button>
      <span className="min-w-12 text-center font-display text-xl font-black text-foreground">
        {quantity}
      </span>
      <button
        aria-label="Увеличить количество"
        className="grid size-10 place-items-center rounded-full text-lg font-black text-foreground transition hover:bg-accentSoft hover:text-accentDark"
        onClick={incrementQuantity}
        type="button"
      >
        +
      </button>
    </div>
  );
}
