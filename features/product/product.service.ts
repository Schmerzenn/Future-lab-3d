import { getProductBySlug } from "@/features/catalog/catalog.service";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";
import { NotFoundError } from "@/lib/errors";

export async function getProductPageData(
  slug: string
): Promise<ProductDetailDto | null> {
  try {
    return await getProductBySlug(slug);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }

    throw error;
  }
}
