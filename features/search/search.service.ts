import { searchCatalogProducts } from "@/features/catalog/catalog.service";

export const SEARCH_RESULT_LIMIT = 24;

export async function getSearchResults(query: string) {
  return searchCatalogProducts(query, SEARCH_RESULT_LIMIT);
}
