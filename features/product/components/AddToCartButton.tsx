"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { addCartItem } from "@/features/cart/cart.store";
import type { CartItemOptions } from "@/features/cart/cart.types";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";

type AddToCartButtonProps = {
  options: CartItemOptions;
  product: ProductDetailDto;
  quantity: number;
};

export function AddToCartButton({
  options,
  product,
  quantity
}: AddToCartButtonProps) {
  const [status, setStatus] = useState<string | null>(null);

  function handleAddToCart() {
    addCartItem({
      image: product.mainImage,
      options,
      price: product.price,
      productId: product.id,
      quantity,
      slug: product.slug,
      title: product.title
    });
    setStatus("Товар добавлен в корзину");
  }

  return (
    <div className="space-y-3">
      <Button fullWidth onClick={handleAddToCart} size="lg">
        Добавить в корзину
      </Button>
      {status ? (
        <p className="text-sm font-semibold text-accentDark" role="status">
          {status}
        </p>
      ) : null}
    </div>
  );
}
