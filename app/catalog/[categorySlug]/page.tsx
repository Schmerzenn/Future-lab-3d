import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui";
import {
  getCategories,
  getCatalogFilterOptions,
  getProducts
} from "@/features/catalog/catalog.service";
import {
  CATALOG_PAGE_SIZE,
  toUrlSearchParams,
  type CatalogPageSearchParams
} from "@/features/catalog/catalog.page-query";
import { parseCatalogProductQuery } from "@/features/catalog/catalog.validation";
import { CatalogFilters } from "@/features/catalog/components/CatalogFilters";
import { CatalogNavigation } from "@/features/catalog/components/CatalogNavigation";
import { CatalogPagination } from "@/features/catalog/components/CatalogPagination";
import { CatalogSort } from "@/features/catalog/components/CatalogSort";
import { ProductGrid } from "@/features/catalog/components/ProductGrid";
import { getWishlistedProductIds } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";
import {
  createBreadcrumbListJsonLd,
  createPageMetadata,
  type SeoBreadcrumbItem
} from "@/lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type CategoryCatalogPageProps = {
  params: Promise<{
    categorySlug: string;
  }>;
  searchParams: Promise<CatalogPageSearchParams>;
};

function getCategoryImageSrc(image: string | null) {
  if (!image) {
    return null;
  }

  if (image.startsWith("/")) {
    return image.startsWith("//") ? null : image;
  }

  if (image.includes(":")) {
    return null;
  }

  return `/${image}`;
}

export async function generateMetadata({
  params
}: CategoryCatalogPageProps): Promise<Metadata> {
  const { categorySlug } = await params;
  const categories = await getCategories();
  const category = categories.find((item) => item.slug === categorySlug);

  if (!category) {
    return createPageMetadata({
      description: "Запрошенная категория каталога не найдена.",
      noIndex: true,
      path: `/catalog/${categorySlug}`,
      title: "Категория не найдена"
    });
  }

  return createPageMetadata({
    description:
      category.seoDescription ??
      category.description ??
      `Товары категории ${category.name} для 3D-печати и кастомного производства.`,
    image: category.image,
    path: `/catalog/${category.slug}`,
    title: category.seoTitle ?? `${category.name} для 3D-печати`
  });
}

export default async function CategoryCatalogPage({
  params,
  searchParams
}: CategoryCatalogPageProps) {
  const { categorySlug } = await params;
  const currentSearchParams = toUrlSearchParams(await searchParams);
  currentSearchParams.delete("category");
  currentSearchParams.delete("pageSize");
  currentSearchParams.delete("search");

  const productSearchParams = new URLSearchParams(currentSearchParams);
  productSearchParams.set("pageSize", String(CATALOG_PAGE_SIZE));
  const filters = parseCatalogProductQuery(productSearchParams);

  const [categories, filterOptions, user] = await Promise.all([
    getCategories(),
    getCatalogFilterOptions(),
    getCurrentUser()
  ]);
  const category = categories.find((item) => item.slug === categorySlug);

  if (!category) {
    notFound();
  }

  const categoryImageSrc = getCategoryImageSrc(category.image);
  const products = await getProducts({
    ...filters,
    categorySlugs: [category.slug],
    categorySlug: category.slug,
  });
  const wishlistedProductIds = await getWishlistedProductIds(
    user?.id,
    products.items.map((product) => product.id)
  );
  const activeFilters = {
    ...filters,
    categorySlugs: [category.slug],
    categorySlug: category.slug
  };
  const pathname = `/catalog/${category.slug}`;
  const breadcrumbs: SeoBreadcrumbItem[] = [
    { href: "/", label: "Главная" },
    { href: "/catalog", label: "Каталог" },
    { label: category.name }
  ];

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <JsonLd
            data={createBreadcrumbListJsonLd(breadcrumbs, pathname)}
            id="category-breadcrumb-json-ld"
          />
          <Breadcrumbs items={breadcrumbs} />

          <section className="overflow-hidden rounded-[2rem] border border-line bg-surface/80 p-6 shadow-soft sm:p-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
              <div>
                <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
                  {category.name}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                  {category.description ??
                    "Подборка опубликованных товаров выбранной категории."}
                </p>
                <p className="mt-5 text-sm font-bold text-muted">
                  Найдено: {products.pagination.totalItems}
                </p>
              </div>
              {categoryImageSrc ? (
                <div className="relative min-h-48 overflow-hidden rounded-[1.5rem] border border-line bg-surfaceMuted lg:min-h-44">
                  <Image
                    alt={category.name}
                    className="object-contain p-5"
                    fill
                    sizes="(min-width: 1024px) 280px, 100vw"
                    src={categoryImageSrc}
                  />
                </div>
              ) : null}
            </div>
          </section>

          <CatalogNavigation>
          <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
            <CatalogFilters
              categories={categories}
              filterOptions={filterOptions}
              filters={activeFilters}
              queryString={currentSearchParams.toString()}
            />

            <section className="space-y-5">
              <CatalogSort
                currentSort={filters.sort}
                pathname={pathname}
                searchParams={currentSearchParams}
              />
              <ProductGrid
                emptyDescription="В этой категории пока нет товаров под выбранные фильтры. Сбросьте параметры или выберите другую категорию."
                isAuthenticated={Boolean(user)}
                products={products.items}
                wishlistedProductIds={wishlistedProductIds}
              />
              <CatalogPagination
                pagination={products.pagination}
                pathname={pathname}
                searchParams={currentSearchParams}
              />
            </section>
          </div>
          </CatalogNavigation>
        </div>
      </Container>
    </main>
  );
}
