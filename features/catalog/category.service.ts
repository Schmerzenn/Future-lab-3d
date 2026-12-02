import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { CategoryDto } from "./catalog.types";

export const categorySelect = {
  description: true,
  id: true,
  image: true,
  name: true,
  seoDescription: true,
  seoTitle: true,
  slug: true
} satisfies Prisma.CategorySelect;

function mapCategory(category: CategoryDto): CategoryDto {
  return category;
}

export async function getCategories(): Promise<CategoryDto[]> {
  const categories = await prisma.category.findMany({
    orderBy: {
      name: "asc"
    },
    select: categorySelect
  });

  return categories.map(mapCategory);
}
