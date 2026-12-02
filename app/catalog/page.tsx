import type { Metadata } from "next";
import Image from "next/image";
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
  createCatalogHref,
  toUrlSearchParams,
  type CatalogPageSearchParams
} from "@/features/catalog/catalog.page-query";
import { parseCatalogProductQuery } from "@/features/catalog/catalog.validation";
import { CatalogFilters } from "@/features/catalog/components/CatalogFilters";
import { CatalogNavigation, CatalogResults } from "@/features/catalog/components/CatalogNavigation";
import { CatalogPagination } from "@/features/catalog/components/CatalogPagination";
import { CatalogSearch } from "@/features/catalog/components/CatalogSearch";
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

export const metadata: Metadata = createPageMetadata({
  description:
    "Каталог товаров для интернет-магазина 3D-печати: фигурки, аксессуары, прототипы, декор и кастомные изделия.",
  path: "/catalog",
  title: "Каталог 3D-печатных изделий"
});

type CatalogPageProps = {
  searchParams: Promise<CatalogPageSearchParams>;
};

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const currentSearchParams = toUrlSearchParams(await searchParams);
  currentSearchParams.delete("pageSize");

  const productSearchParams = new URLSearchParams(currentSearchParams);
  productSearchParams.set("pageSize", String(CATALOG_PAGE_SIZE));
  const filters = parseCatalogProductQuery(productSearchParams);

  const [categories, filterOptions, products, user] = await Promise.all([
    getCategories(),
    getCatalogFilterOptions(),
    getProducts(filters),
    getCurrentUser()
  ]);
  const wishlistedProductIds = await getWishlistedProductIds(
    user?.id,
    products.items.map((product) => product.id)
  );
  const activeCategory = categories.find(
    (category) => filters.categorySlugs?.length === 1 && category.slug === filters.categorySlugs[0]
  );
  const breadcrumbs: SeoBreadcrumbItem[] = [
    { href: "/", label: "Главная" },
    { label: "Каталог" }
  ];

  return (
    <main className="pb-10 sm:pb-14">
      <JsonLd
        data={createBreadcrumbListJsonLd(breadcrumbs, "/catalog")}
        id="catalog-breadcrumb-json-ld"
      />
      <section className="relative isolate w-full overflow-hidden bg-[#EDEAE5] text-foreground" aria-labelledby="catalog-title">
        <Image
          alt="Каталог готовых изделий 3D-печати"
          className="object-cover object-[45%_center] sm:object-center"
          fill
          priority
          sizes="100vw"
          src="/images/banner/catalog-light.png"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#F4F2EF]/95 via-[#F4F2EF]/80 to-[#F4F2EF]/30 sm:from-[#F4F2EF]/90 sm:via-[#F4F2EF]/55 sm:to-transparent" />
        <Container className="relative z-10 flex min-h-[340px] flex-col justify-center py-12 sm:min-h-[360px] lg:min-h-[380px]">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-accentDark">
              Каталог 3D-печати
            </p>
            <h1 id="catalog-title" className="mt-4 max-w-3xl font-display text-4xl font-black leading-tight text-foreground sm:text-5xl lg:text-6xl">
              {activeCategory
                ? `Каталог: ${activeCategory.name}`
                : "Готовые изделия для 3D-печати"}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#383C42]">
              Выберите готовое изделие, материал, цвет и параметры печати.
              Для нестандартной задачи можно перейти к кастомному заказу.
            </p>
          </div>
        </Container>
      </section>

      <Container size="xl" className="pt-7 sm:pt-9">
        <div className="space-y-7">
          <Breadcrumbs items={breadcrumbs} />

          <CatalogNavigation>
            <section aria-label="Каталог товаров" className="grid min-w-0 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[290px_minmax(0,1fr)]">
              <CatalogFilters categories={categories} filterOptions={filterOptions} filters={filters} key={currentSearchParams.toString()} queryString={currentSearchParams.toString()} />
              <div className="min-w-0 space-y-6">
                <div className="space-y-5 rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-6">
                  <CatalogSearch key={currentSearchParams.toString()} queryString={currentSearchParams.toString()} value={filters.search} />
                  <div className="flex flex-col gap-4 border-t border-line pt-4">
                    <p aria-live="polite" className="text-sm font-semibold text-muted">Найдено товаров: <span className="text-foreground">{products.pagination.totalItems}</span></p>
                    <CatalogSort currentSort={filters.sort} pathname="/catalog" searchParams={currentSearchParams} />
                  </div>
                </div>
                <CatalogResults>
                  <div className="space-y-6">
                    <ProductGrid
                      emptyActionHref={filters.search ? createCatalogHref("/catalog", currentSearchParams, { page: undefined, search: undefined }) : undefined}
                      emptyActionLabel={filters.search ? "Очистить поиск" : undefined}
                      emptyDescription={filters.search ? `По запросу «${filters.search}» ничего не найдено. Попробуйте другое название или измените фильтры.` : undefined}
                      isAuthenticated={Boolean(user)}
                      layout="sidebar"
                      products={products.items}
                      wishlistedProductIds={wishlistedProductIds}
                    />
                    <CatalogPagination pagination={products.pagination} pathname="/catalog" searchParams={currentSearchParams} />
                  </div>
                </CatalogResults>
              </div>
            </section>
          </CatalogNavigation>
        </div>
      </Container>
    </main>
  );
}
