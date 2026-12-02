import type { CatalogSort } from "@/features/catalog/catalog.types";
import { createCatalogHref } from "@/features/catalog/catalog.page-query";
import { CatalogNavLink } from "./CatalogNavigation";

type CatalogSortProps = {
  currentSort: CatalogSort;
  pathname: string;
  searchParams: URLSearchParams;
};

const sortOptions: Array<{
  label: string;
  value: CatalogSort;
}> = [
  { label: "Рекомендуемые", value: "featured" },
  { label: "Новее", value: "newest" },
  { label: "Дешевле", value: "price-asc" },
  { label: "Дороже", value: "price-desc" },
  { label: "Название А-Я", value: "title-asc" },
  { label: "Название Я-А", value: "title-desc" }
];

export function CatalogSort({
  currentSort,
  pathname,
  searchParams
}: CatalogSortProps) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
        Сортировка
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {sortOptions.map((option) => {
          const isActive = option.value === currentSort;

          return (
            <CatalogNavLink
              className={
                isActive
                  ? "rounded-full bg-foreground px-4 py-2 text-sm font-bold text-white"
                  : "rounded-full px-4 py-2 text-sm font-bold text-muted transition hover:bg-accentSoft hover:text-accentDark"
              }
              href={createCatalogHref(pathname, searchParams, {
                page: undefined,
                sort: option.value === "featured" ? undefined : option.value
              })}
              key={option.value}
            >
              {option.label}
            </CatalogNavLink>
          );
        })}
      </div>
    </div>
  );
}
