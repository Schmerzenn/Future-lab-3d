import type { MetadataRoute } from "next";
import { getCategories } from "@/features/catalog/catalog.service";
import { prisma } from "@/lib/db/prisma";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    getCategories(),
    prisma.product.findMany({
      orderBy: {
        updatedAt: "desc"
      },
      select: {
        slug: true,
        updatedAt: true
      },
      where: {
        isPublished: true
      }
    })
  ]);
  const now = new Date();

  return [
    {
      changeFrequency: "weekly",
      lastModified: now,
      priority: 1,
      url: absoluteUrl("/")
    },
    {
      changeFrequency: "daily",
      lastModified: now,
      priority: 0.9,
      url: absoluteUrl("/catalog")
    },
    {
      changeFrequency: "monthly",
      lastModified: now,
      priority: 0.7,
      url: absoluteUrl("/custom-order")
    },
    ...categories.map((category) => ({
      changeFrequency: "weekly" as const,
      lastModified: now,
      priority: 0.8,
      url: absoluteUrl(`/catalog/${category.slug}`)
    })),
    ...products.map((product) => ({
      changeFrequency: "weekly" as const,
      lastModified: product.updatedAt,
      priority: 0.7,
      url: absoluteUrl(`/product/${product.slug}`)
    }))
  ];
}
