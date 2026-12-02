import { Badge } from "@/components/ui";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";
import { WishlistButton } from "@/features/wishlist/components/WishlistButton";

type ProductInfoProps = {
  initialIsWishlisted?: boolean;
  isAuthenticated?: boolean;
  product: ProductDetailDto;
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function ProductInfo({
  initialIsWishlisted = false,
  isAuthenticated = false,
  product
}: ProductInfoProps) {
  return (
    <section className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>{product.category.name}</Badge>
          <span className="rounded-full bg-accentSoft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-accentDark">
            {product.inStock ? "В наличии" : "Под заказ"}
          </span>
        </div>

        <div>
          <h1 className="font-display text-4xl font-black tracking-tight text-foreground sm:text-5xl">
            {product.title}
          </h1>
          <p className="mt-4 text-base leading-7 text-muted">
            {product.shortDescription}
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <p className="font-display text-4xl font-black text-foreground">
            {priceFormatter.format(product.price)}
          </p>
          <WishlistButton
            initialIsWishlisted={initialIsWishlisted}
            isAuthenticated={isAuthenticated}
            productId={product.id}
            variant="wide"
          />
        </div>
      </div>

    </section>
  );
}
