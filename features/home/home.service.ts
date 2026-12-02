import { getProducts } from "@/features/catalog/catalog.service";

const HOME_FEATURED_PRODUCT_LIMIT = 3;

export async function getHomePageData() {
  const products = await getProducts({
    page: 1,
    pageSize: HOME_FEATURED_PRODUCT_LIMIT,
    sort: "featured"
  });

  return {
    featuredProducts: products.items
  };
}
