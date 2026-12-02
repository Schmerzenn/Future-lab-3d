"use client";

import Image from "next/image";
import { useState } from "react";
import type {
  ProductDetailDto,
  ProductImageDto
} from "@/features/catalog/catalog.types";

type ProductGalleryProps = {
  product: ProductDetailDto;
};

function getGalleryImages(product: ProductDetailDto): ProductImageDto[] {
  const images = product.images.length
    ? product.images
    : [
        {
          alt: product.title,
          id: `${product.id}-main`,
          sortOrder: 0,
          url: product.mainImage
        }
      ];

  return images.reduce<ProductImageDto[]>((accumulator, image) => {
    if (!accumulator.some((item) => item.url === image.url)) {
      accumulator.push(image);
    }

    return accumulator;
  }, []);
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const images = getGalleryImages(product);
  const [activeIndex, setActiveIndex] = useState(0);
  const mainImage = images[activeIndex] ?? images[0];

  return (
    <section className="space-y-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-line bg-surfaceMuted shadow-soft">
        <Image
          alt={mainImage.alt ?? product.title}
          className="object-contain p-6 sm:p-8"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          src={mainImage.url}
        />
      </div>

      <div className="grid grid-cols-4 gap-3 sm:grid-cols-5" aria-label="Миниатюры товара">
        {images.map((image, index) => (
          <button
            aria-label={`Показать изображение ${index + 1}`}
            aria-pressed={activeIndex === index}
            className={`relative aspect-[4/3] overflow-hidden rounded-xl border bg-surfaceMuted transition hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${activeIndex === index ? "border-accent" : "border-line"}`}
            key={image.id}
            onClick={() => setActiveIndex(index)}
            type="button"
          >
            <Image
              alt={image.alt ?? product.title}
              className="object-contain p-2"
              fill
              sizes="120px"
              src={image.url}
            />
          </button>
        ))}
      </div>
      <dl className="grid gap-3 rounded-2xl border border-line bg-surface p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-muted">Материалы</dt><dd className="mt-1 font-semibold">{product.materialOptions.join(", ") || "Уточняются"}</dd></div>
        <div><dt className="text-muted">Цвета</dt><dd className="mt-1 font-semibold">{product.colorOptions.join(", ") || "Уточняются"}</dd></div>
        <div><dt className="text-muted">Размеры</dt><dd className="mt-1 font-semibold">{product.sizeOptions.join(", ") || "Уточняются"}</dd></div>
        <div><dt className="text-muted">Время печати</dt><dd className="mt-1 font-semibold">от {product.printTimeHours} ч</dd></div>
      </dl>
    </section>
  );
}
