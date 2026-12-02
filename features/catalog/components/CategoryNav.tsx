import Link from "next/link";
import type { CategoryDto } from "@/features/catalog/catalog.types";

type CategoryNavProps = {
  categories: CategoryDto[];
  currentCategorySlug?: string;
  queryString?: string;
};

function getCategoryHref(slug?: string, queryString = "") {
  return `${slug ? `/catalog/${slug}` : "/catalog"}${queryString}`;
}

export function CategoryNav({
  categories,
  currentCategorySlug,
  queryString = ""
}: CategoryNavProps) {
  return (
    <nav aria-label="Категории каталога" className="overflow-x-auto">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link
          className={
            currentCategorySlug
              ? "rounded-full px-4 py-2 text-sm font-bold text-muted transition hover:bg-accentSoft hover:text-accentDark"
              : "rounded-full bg-foreground px-4 py-2 text-sm font-bold text-white"
          }
          href={getCategoryHref(undefined, queryString)}
        >
          Все товары
        </Link>

        {categories.map((category) => {
          const isActive = category.slug === currentCategorySlug;

          return (
            <Link
              className={
                isActive
                  ? "rounded-full bg-foreground px-4 py-2 text-sm font-bold text-white"
                  : "rounded-full px-4 py-2 text-sm font-bold text-muted transition hover:bg-accentSoft hover:text-accentDark"
              }
              href={getCategoryHref(category.slug, queryString)}
              key={category.id}
            >
              {category.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
