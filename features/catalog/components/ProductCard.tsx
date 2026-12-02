import Image from "next/image";
import Link from "next/link";
import type { ProductListItemDto } from "@/features/catalog/catalog.types";
import { WishlistButton } from "@/features/wishlist/components/WishlistButton";

type ProductCardProps = {
  headingLevel?: 2 | 3;
  initialIsWishlisted?: boolean;
  isAuthenticated?: boolean;
  product: ProductListItemDto;
  refreshOnWishlistToggle?: boolean;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function ProductCard({
  headingLevel = 2,
  initialIsWishlisted = false,
  isAuthenticated = false,
  product,
  refreshOnWishlistToggle = false
}: ProductCardProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";

  return (
    <article className="group flex h-full min-w-0 w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition-shadow duration-200 hover:shadow-lift">
      <Link
        className="relative block aspect-[4/3] w-full shrink-0 overflow-hidden bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        href={`/product/${product.slug}`}
      >
        <Image
          alt={product.title}
          className="object-contain p-6 transition duration-300 group-hover:scale-105"
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
          src={product.mainImage}
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <Link
            className="block min-w-0 truncate text-xs font-bold uppercase tracking-[0.16em] text-muted transition hover:text-accentDark"
            href={`/catalog/${product.category.slug}`}
            title={product.category.name}
          >
            {product.category.name}
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <span className="whitespace-nowrap rounded-full bg-accentSoft px-3 py-1 text-xs font-bold text-accentDark">
              {product.inStock ? "В наличии" : "Под заказ"}
            </span>
            <WishlistButton
              initialIsWishlisted={initialIsWishlisted}
              isAuthenticated={isAuthenticated}
              productId={product.id}
              refreshOnToggle={refreshOnWishlistToggle}
            />
          </div>
        </div>

        <Heading className="mt-3 h-[3.125rem] line-clamp-2 font-display text-lg font-black leading-snug text-foreground">
          <Link
            className="transition hover:text-accentDark"
            href={`/product/${product.slug}`}
          >
            {product.title}
          </Link>
        </Heading>
        <p className="mt-2 h-12 line-clamp-2 text-sm leading-6 text-muted">
          {product.shortDescription}
        </p>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-2xl font-black text-foreground">
              {priceFormatter.format(product.price)}
            </p>
            <p className="mt-1 text-xs font-semibold text-muted">
              от {product.printTimeHours} ч печати
            </p>
          </div>
          <Link
            className="shrink-0 text-sm font-bold text-accentDark transition hover:text-accent"
            href={`/product/${product.slug}`}
          >
            Подробнее
          </Link>
        </div>
      </div>
    </article>
  );
}
