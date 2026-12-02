"use client";

import { useState } from "react";
import type { CartItemOptions } from "@/features/cart/cart.types";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";
import { AddToCartButton } from "./AddToCartButton";

type ProductOptionsProps = {
  product: ProductDetailDto;
};

type OptionGroupProps = {
  label: string;
  name: keyof CartItemOptions;
  selectedValue: string;
  values: string[];
  onChange: (name: keyof CartItemOptions, value: string) => void;
};

function getDefaultOption(values: string[]) {
  return values[0] ?? "Стандарт";
}

function OptionGroup({
  label,
  name,
  onChange,
  selectedValue,
  values
}: OptionGroupProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {values.map((value) => (
          <label
            className="cursor-pointer rounded-full border border-line bg-white/70 px-4 py-2 text-sm font-bold text-foreground transition has-[:checked]:border-accent has-[:checked]:bg-accentSoft has-[:checked]:text-accentDark"
            key={`${name}-${value}`}
          >
            <input
              checked={selectedValue === value}
              className="sr-only"
              name={name}
              onChange={() => onChange(name, value)}
              type="radio"
              value={value}
            />
            {value}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ProductOptions({ product }: ProductOptionsProps) {
  const [selectedOptions, setSelectedOptions] = useState<CartItemOptions>({
    color: getDefaultOption(product.colorOptions),
    material: getDefaultOption(product.materialOptions),
    size: getDefaultOption(product.sizeOptions)
  });
  const [quantity, setQuantity] = useState(1);

  function handleOptionChange(name: keyof CartItemOptions, value: string) {
    setSelectedOptions((currentOptions) => ({
      ...currentOptions,
      [name]: value
    }));
  }

  function incrementQuantity() {
    setQuantity((currentQuantity) => currentQuantity + 1);
  }

  function decrementQuantity() {
    setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1));
  }

  return (
    <div className="space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-soft">
      <div>
        <h2 className="font-display text-2xl font-black text-foreground">
          Параметры печати
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Корзина учитывает материал, цвет и размер как отдельную конфигурацию
          товара.
        </p>
      </div>

      <OptionGroup
        label="Материал"
        name="material"
        onChange={handleOptionChange}
        selectedValue={selectedOptions.material}
        values={product.materialOptions}
      />
      <OptionGroup
        label="Цвет"
        name="color"
        onChange={handleOptionChange}
        selectedValue={selectedOptions.color}
        values={product.colorOptions}
      />
      <OptionGroup
        label="Размер"
        name="size"
        onChange={handleOptionChange}
        selectedValue={selectedOptions.size}
        values={product.sizeOptions}
      />

      <div className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
          Количество
        </p>
        <div className="flex w-fit items-center rounded-full border border-line bg-white/70 p-1">
          <button
            className="grid size-10 place-items-center rounded-full text-lg font-black text-foreground transition hover:bg-accentSoft hover:text-accentDark"
            onClick={decrementQuantity}
            type="button"
          >
            -
          </button>
          <span
            className="min-w-12 text-center font-display text-xl font-black text-foreground"
            suppressHydrationWarning
          >
            {quantity}
          </span>
          <button
            className="grid size-10 place-items-center rounded-full text-lg font-black text-foreground transition hover:bg-accentSoft hover:text-accentDark"
            onClick={incrementQuantity}
            type="button"
          >
            +
          </button>
        </div>
      </div>

      <div>
        <AddToCartButton
          options={selectedOptions}
          product={product}
          quantity={quantity}
        />
      </div>
    </div>
  );
}
