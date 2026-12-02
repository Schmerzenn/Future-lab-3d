import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Card, Container, EmptyState } from "@/components/ui";
import { ProductGrid } from "@/features/catalog/components/ProductGrid";
import { SearchInput } from "@/features/search/components/SearchInput";
import { getSearchResults } from "@/features/search/search.service";
import {
  parseSearchQueryParam,
  type SearchQueryValidationResult
} from "@/features/search/search.validation";
import { getWishlistedProductIds } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Поиск",
  description: "Поиск товаров по названию, описанию, категории и материалу."
};

type SearchPageSearchParams = {
  q?: string | string[];
};

type SearchPageProps = {
  searchParams: Promise<SearchPageSearchParams>;
};

function SearchStateMessage({
  queryState
}: {
  queryState: SearchQueryValidationResult;
}) {
  if (queryState.status === "valid") {
    return null;
  }

  if (queryState.status === "invalid") {
    return (
      <Card className="border-amber-200 bg-amber-50 text-amber-800">
        <h2 className="font-display text-2xl font-bold">Запрос не обработан</h2>
        <p className="mt-3 text-sm leading-6">{queryState.message}</p>
      </Card>
    );
  }

  return (
    <EmptyState
      action={
        <Link
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark"
          href="/catalog"
        >
          Перейти в каталог
        </Link>
      }
      description="Введите название товара, материал или категорию, чтобы быстро найти подходящее изделие."
      title="Начните поиск"
    />
  );
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const currentSearchParams = await searchParams;
  const queryState = parseSearchQueryParam(currentSearchParams.q);
  const products =
    queryState.status === "valid" ? await getSearchResults(queryState.query) : [];
  const user = products.length > 0 ? await getCurrentUser() : null;
  const wishlistedProductIds = await getWishlistedProductIds(
    user?.id,
    products.map((product) => product.id)
  );

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { label: "Поиск" }
            ]}
          />

          <section className="rounded-[2rem] border border-line bg-surface/80 p-6 shadow-soft sm:p-8">
            <div className="grid gap-5 lg:grid-cols-[1fr_minmax(320px,520px)] lg:items-end">
              <div>
                <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
                  Поиск по товарам
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                  Ищем по названию, описанию, категории и материалу. Для точного
                  результата используйте короткий запрос: например, PLA, ваза или
                  держатель.
                </p>
              </div>
              <SearchInput
                defaultValue={queryState.query}
                inputId="search-page-query"
              />
            </div>
          </section>

          <SearchStateMessage queryState={queryState} />

          {queryState.status === "valid" ? (
            <section className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-3xl font-bold text-foreground">
                    Результаты
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Запрос: <span className="font-semibold">“{queryState.query}”</span>
                  </p>
                </div>
                <p className="text-sm font-bold text-muted">
                  Найдено: {products.length}
                </p>
              </div>
              <ProductGrid
                emptyActionHref="/catalog"
                emptyActionLabel="Смотреть каталог"
                emptyDescription="По этому запросу ничего не найдено. Попробуйте другое название, материал или категорию."
                emptyTitle="Ничего не найдено"
                isAuthenticated={Boolean(user)}
                products={products}
                wishlistedProductIds={wishlistedProductIds}
              />
            </section>
          ) : null}
        </div>
      </Container>
    </main>
  );
}
