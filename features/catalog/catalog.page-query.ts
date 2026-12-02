export type CatalogPageSearchParams = Record<
  string,
  string | string[] | undefined
>;

export const CATALOG_PAGE_SIZE = 9;

export function toUrlSearchParams(searchParams: CatalogPageSearchParams = {}) {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
      return;
    }

    if (typeof value === "string" && value.trim()) {
      params.set(key, value);
    }
  });

  return params;
}

export function parseCatalogPage(searchParams: URLSearchParams) {
  const rawPage = searchParams.get("page");

  if (!rawPage) {
    return 1;
  }

  const page = Number(rawPage);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function buildForwardedCatalogQuery(
  searchParams: URLSearchParams,
  omittedKeys = ["page"]
) {
  const forwardedParams = new URLSearchParams(searchParams);

  omittedKeys.forEach((key) => forwardedParams.delete(key));

  const query = forwardedParams.toString();

  return query ? `?${query}` : "";
}

export function createCatalogHref(
  pathname: string,
  searchParams: URLSearchParams,
  updates: Record<string, string | number | undefined>
) {
  const nextParams = new URLSearchParams(searchParams);

  Object.entries(updates).forEach(([key, value]) => {
    if (value === undefined || value === "") {
      nextParams.delete(key);
      return;
    }

    nextParams.set(key, String(value));
  });

  const query = nextParams.toString();

  return query ? `${pathname}?${query}` : pathname;
}
