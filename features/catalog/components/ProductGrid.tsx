import Link from "next/link";
import { EmptyState } from "@/components/ui";
import type { ProductListItemDto } from "@/features/catalog/catalog.types";
import { ProductCard } from "./ProductCard";

type ProductGridProps = {
  emptyActionHref?: string;
  emptyActionLabel?: string;
  emptyDescription?: string;
  emptyTitle?: string;
  isAuthenticated?: boolean;
  layout?: "default" | "sidebar";
  products: ProductListItemDto[];
  refreshWishlistOnToggle?: boolean;
  wishlistedProductIds?: string[];
};

export function ProductGrid({
  emptyActionHref = "/catalog",
  emptyActionLabel = "Смотреть весь каталог",
  emptyDescription = "Попробуйте открыть общий каталог или изменить параметры в адресной строке.",
  emptyTitle = "Товары не найдены",
  isAuthenticated = false,
  layout = "default",
  products,
  refreshWishlistOnToggle = false,
  wishlistedProductIds = []
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <EmptyState
        action={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
            href={emptyActionHref}
          >
            {emptyActionLabel}
          </Link>
        }
        description={emptyDescription}
        title={emptyTitle}
      />
    );
  }

  const wishlistedProductIdSet = new Set(wishlistedProductIds);

  return (
    <div className={`grid min-w-0 grid-cols-1 items-stretch gap-6 md:grid-cols-2 ${layout === "sidebar" ? "xl:grid-cols-3" : "min-[1200px]:grid-cols-4"}`}>
      {products.map((product) => (
        <ProductCard
          initialIsWishlisted={wishlistedProductIdSet.has(product.id)}
          isAuthenticated={isAuthenticated}
          key={product.id}
          product={product}
          refreshOnWishlistToggle={refreshWishlistOnToggle}
        />
      ))}
    </div>
  );
}
