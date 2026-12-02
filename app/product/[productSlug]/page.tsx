import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui";
import { ProductGallery } from "@/features/product/components/ProductGallery";
import { ProductInfo } from "@/features/product/components/ProductInfo";
import { ProductOptions } from "@/features/product/components/ProductOptions";
import { getProductPageData } from "@/features/product/product.service";
import { isProductWishlisted } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";
import {
  createBreadcrumbListJsonLd,
  createPageMetadata,
  createProductJsonLd,
  type SeoBreadcrumbItem
} from "@/lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ProductPageProps = {
  params: Promise<{
    productSlug: string;
  }>;
};

export async function generateMetadata({
  params
}: ProductPageProps): Promise<Metadata> {
  const { productSlug } = await params;
  const product = await getProductPageData(productSlug);

  if (!product) {
    return createPageMetadata({
      description: "Запрошенный товар не найден или снят с публикации.",
      noIndex: true,
      path: `/product/${productSlug}`,
      title: "Товар не найден"
    });
  }

  return createPageMetadata({
    description: product.seoDescription ?? product.shortDescription,
    image: product.mainImage,
    path: `/product/${product.slug}`,
    title: product.seoTitle ?? product.title
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { productSlug } = await params;
  const [product, user] = await Promise.all([
    getProductPageData(productSlug),
    getCurrentUser()
  ]);

  if (!product) {
    notFound();
  }

  const initialIsWishlisted = user
    ? await isProductWishlisted(user.id, product.id)
    : false;
  const productPath = `/product/${product.slug}`;
  const breadcrumbs: SeoBreadcrumbItem[] = [
    { href: "/", label: "Главная" },
    { href: "/catalog", label: "Каталог" },
    {
      href: `/catalog/${product.category.slug}`,
      label: product.category.name
    },
    { label: product.title }
  ];

  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <JsonLd
            data={[
              createBreadcrumbListJsonLd(breadcrumbs, productPath),
              createProductJsonLd(product)
            ]}
            id="product-json-ld"
          />
          <Breadcrumbs items={breadcrumbs} />

          <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-start">
            <ProductGallery product={product} />
            <div className="space-y-6">
              <ProductInfo
                initialIsWishlisted={initialIsWishlisted}
                isAuthenticated={Boolean(user)}
                product={product}
              />
              <ProductOptions product={product} />
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}
