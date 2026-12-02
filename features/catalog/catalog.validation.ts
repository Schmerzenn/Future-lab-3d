import { BadRequestError } from "@/lib/errors";
import { SLUG_PATTERN } from "@/lib/validation";
import { sanitizeUserString } from "@/lib/sanitize";
import type { CatalogProductQuery, CatalogSort } from "./catalog.types";
import { CATALOG_PAGE_SIZE } from "./catalog.page-query";

const DEFAULT_PAGE = 1;
const MAX_PAGE_SIZE = 48;

const SORT_VALUES = new Set<CatalogSort>([
  "featured",
  "newest",
  "price-asc",
  "price-desc",
  "title-asc",
  "title-desc"
]);

function readValue(searchParams: URLSearchParams, key: string) {
  const value = searchParams.get(key);

  return value ? sanitizeUserString(value) || undefined : undefined;
}

function parsePositiveInt(value: string | undefined, field: string, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new BadRequestError(`${field} must be a positive integer`, { field });
  }

  return parsed;
}

function parsePrice(value: string | undefined, field: string) {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(parsed) || parsed < 0) {
    throw new BadRequestError(`${field} must be a non-negative number`, { field });
  }

  return parsed;
}

function parseBoolean(value: string | undefined, field: string) {
  if (!value) {
    return undefined;
  }

  if (["true", "1", "yes"].includes(value.toLowerCase())) {
    return true;
  }

  if (["false", "0", "no"].includes(value.toLowerCase())) {
    return false;
  }

  throw new BadRequestError(`${field} must be true or false`, { field });
}

function parseSlug(value: string | undefined, field: string) {
  if (!value) {
    return undefined;
  }

  if (!SLUG_PATTERN.test(value)) {
    throw new BadRequestError(`${field} has invalid format`, { field });
  }

  return value;
}

function parseSort(value: string | undefined) {
  if (!value) {
    return "featured";
  }

  if (!SORT_VALUES.has(value as CatalogSort)) {
    throw new BadRequestError("sort has unsupported value", {
      allowedValues: Array.from(SORT_VALUES),
      field: "sort"
    });
  }

  return value as CatalogSort;
}

function parseSearch(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  if (value.length > 100) {
    throw new BadRequestError("search must be 100 characters or shorter", {
      field: "search"
    });
  }

  return value;
}

function parseOption(value: string | undefined, field: string) {
  if (!value) {
    return undefined;
  }

  if (value.length > 60) {
    throw new BadRequestError(`${field} must be 60 characters or shorter`, {
      field
    });
  }

  return value;
}

function parseOptions(searchParams: URLSearchParams, field: "category" | "material" | "color") {
  const values = searchParams.getAll(field);
  if (values.length > 30) {
    throw new BadRequestError(`${field} has too many values`, { field });
  }
  return Array.from(new Set(values.map((value) => {
    const sanitized = sanitizeUserString(value);
    return field === "category"
      ? parseSlug(sanitized, field)
      : parseOption(sanitized, field);
  }).filter((value): value is string => Boolean(value))));
}

export function parseCatalogProductQuery(
  searchParams: URLSearchParams
): CatalogProductQuery {
  const page = parsePositiveInt(readValue(searchParams, "page"), "page", DEFAULT_PAGE);
  const requestedPageSize = parsePositiveInt(
    readValue(searchParams, "pageSize"),
    "pageSize",
    CATALOG_PAGE_SIZE
  );
  const pageSize = Math.min(requestedPageSize, MAX_PAGE_SIZE);
  const minPrice = parsePrice(readValue(searchParams, "minPrice"), "minPrice");
  const maxPrice = parsePrice(readValue(searchParams, "maxPrice"), "maxPrice");
  const categorySlugs = parseOptions(searchParams, "category");
  const materials = parseOptions(searchParams, "material");
  const colors = parseOptions(searchParams, "color");

  if (
    typeof minPrice === "number" &&
    typeof maxPrice === "number" &&
    minPrice > maxPrice
  ) {
    throw new BadRequestError("minPrice must be less than or equal to maxPrice", {
      maxPrice,
      minPrice
    });
  }

  return {
    categorySlug: categorySlugs[0],
    categorySlugs,
    color: colors[0],
    colors,
    inStock: parseBoolean(readValue(searchParams, "inStock"), "inStock"),
    material: materials[0],
    materials,
    maxPrice,
    minPrice,
    page,
    pageSize,
    search: parseSearch(readValue(searchParams, "search")),
    sort: parseSort(readValue(searchParams, "sort"))
  };
}

export function parseProductSlug(slug: string) {
  const parsedSlug = parseSlug(slug.trim(), "slug");

  if (!parsedSlug) {
    throw new BadRequestError("slug is required", { field: "slug" });
  }

  return parsedSlug;
}
