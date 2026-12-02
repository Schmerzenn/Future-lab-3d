import type { PaginationDto } from "@/features/catalog/catalog.types";
import { createCatalogHref } from "@/features/catalog/catalog.page-query";
import { CatalogNavLink } from "./CatalogNavigation";

type CatalogPaginationProps = {
  pagination: PaginationDto;
  pathname: string;
  searchParams: URLSearchParams;
};

function getVisiblePages(currentPage: number, totalPages: number) {
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);

  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export function CatalogPagination({
  pagination,
  pathname,
  searchParams
}: CatalogPaginationProps) {
  if (pagination.totalPages <= 1) {
    return null;
  }

  const pages = getVisiblePages(pagination.page, pagination.totalPages);

  return (
    <nav
      aria-label="Пагинация каталога"
      className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm font-semibold text-muted">
        Страница {pagination.page} из {pagination.totalPages}
      </p>

      <div className="flex flex-wrap gap-2">
        {pagination.hasPreviousPage ? (
          <CatalogNavLink
            className="rounded-full border border-line px-4 py-2 text-sm font-bold text-foreground transition hover:border-accent hover:text-accentDark"
            href={createCatalogHref(pathname, searchParams, {
              page: pagination.page - 1 === 1 ? undefined : pagination.page - 1
            })}
          >
            Назад
          </CatalogNavLink>
        ) : null}

        {pages.map((page) => (
          <CatalogNavLink
            current={page === pagination.page}
            className={
              page === pagination.page
                ? "rounded-full bg-foreground px-4 py-2 text-sm font-bold text-white"
                : "rounded-full border border-line px-4 py-2 text-sm font-bold text-foreground transition hover:border-accent hover:text-accentDark"
            }
            href={createCatalogHref(pathname, searchParams, {
              page: page === 1 ? undefined : page
            })}
            key={page}
          >
            {page}
          </CatalogNavLink>
        ))}

        {pagination.hasNextPage ? (
          <CatalogNavLink
            className="rounded-full border border-line px-4 py-2 text-sm font-bold text-foreground transition hover:border-accent hover:text-accentDark"
            href={createCatalogHref(pathname, searchParams, {
              page: pagination.page + 1
            })}
          >
            Вперед
          </CatalogNavLink>
        ) : null}
      </div>
    </nav>
  );
}
