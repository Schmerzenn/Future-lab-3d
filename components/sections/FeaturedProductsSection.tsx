import Link from "next/link";
import { ActionLink, Container, SectionHeading } from "@/components/ui";
import type { ProductListItemDto } from "@/features/catalog/catalog.types";
import { ProductCard } from "@/features/catalog/components/ProductCard";

type FeaturedProductsSectionProps = {
  isAuthenticated: boolean;
  products: ProductListItemDto[];
  wishlistedProductIds: string[];
};

export function FeaturedProductsSection({ isAuthenticated, products, wishlistedProductIds }: FeaturedProductsSectionProps) {
  const featured = products.slice(0, 3);
  const wishlistedIds = new Set(wishlistedProductIds);
  return (
    <section className="py-20 sm:py-24 lg:py-28" aria-labelledby="featured-title">
      <Container>
        <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <SectionHeading eyebrow="Каталог" title={<span id="featured-title">Готовые изделия из каталога</span>} description="Если у вас нет собственной модели, выберите готовое решение из каталога." />
          <Link className="w-fit shrink-0 border-b border-foreground pb-1 text-sm font-bold transition hover:border-accent hover:text-accentDark" href="/catalog">Весь каталог ↗</Link>
        </div>
        {featured.length ? (
          <div className="mt-11 grid items-stretch gap-7 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard
                headingLevel={3}
                initialIsWishlisted={wishlistedIds.has(product.id)}
                isAuthenticated={isAuthenticated}
                key={product.id}
                product={product}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 border-t border-line py-12">
            <p className="text-muted">Каталог пока наполняется. Свою модель уже можно отправить на расчёт.</p>
            <ActionLink className="mt-6" href="/custom-order">Загрузить 3D-модель</ActionLink>
          </div>
        )}
      </Container>
    </section>
  );
}
