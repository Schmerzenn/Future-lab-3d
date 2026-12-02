import type { Metadata } from "next";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";

const fallbackSiteUrl = "http://localhost:3000";

function normalizeSiteUrl(url: string) {
  return url.replace(/\/+$/, "");
}

export const siteConfig = {
  description:
    "Лаборатория будущего — 3D-печать по вашей модели, настройка материалов и заказ готовых изделий.",
  locale: "ru_RU",
  name: "Лаборатория будущего",
  title: "3D-печать по вашей модели",
  url: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL ?? fallbackSiteUrl)
};

export function absoluteUrl(path = "/") {
  return new URL(path, siteConfig.url).toString();
}

type PageMetadataInput = {
  description: string;
  image?: string | null;
  noIndex?: boolean;
  path: string;
  title: string;
};

export const defaultMetadata: Metadata = {
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name }],
  alternates: {
    canonical: absoluteUrl("/")
  },
  creator: siteConfig.name,
  description: siteConfig.description,
  formatDetection: {
    email: false,
    telephone: false
  },
  keywords: [
    "3D-печать",
    "интернет-магазин 3D-печати",
    "кастомные изделия",
    "прототипирование",
    "PLA",
    "PETG"
  ],
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    description: siteConfig.description,
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: `${siteConfig.title} | ${siteConfig.name}`,
    type: "website",
    url: absoluteUrl("/")
  },
  publisher: siteConfig.name,
  robots: {
    follow: true,
    googleBot: {
      follow: true,
      index: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    },
    index: true
  },
  title: {
    default: `${siteConfig.title} | ${siteConfig.name}`,
    template: `%s | ${siteConfig.name}`
  },
  twitter: {
    card: "summary",
    description: siteConfig.description,
    title: `${siteConfig.title} | ${siteConfig.name}`
  }
};

export function createPageMetadata({
  description,
  image,
  noIndex = false,
  path,
  title
}: PageMetadataInput): Metadata {
  const pageUrl = absoluteUrl(path);
  const imageUrl = image ? absoluteUrl(image) : undefined;

  return {
    alternates: {
      canonical: pageUrl
    },
    description,
    openGraph: {
      description,
      images: imageUrl
        ? [
            {
              alt: title,
              url: imageUrl
            }
          ]
        : undefined,
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      title,
      type: "website",
      url: pageUrl
    },
    robots: noIndex
      ? {
          follow: false,
          index: false
        }
      : undefined,
    title,
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      description,
      images: imageUrl ? [imageUrl] : undefined,
      title
    }
  };
}

export type SeoBreadcrumbItem = {
  href?: string;
  label: string;
};

export function createBreadcrumbListJsonLd(
  items: SeoBreadcrumbItem[],
  currentPath: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      item: absoluteUrl(item.href ?? currentPath),
      name: item.label,
      position: index + 1
    }))
  };
}

export function createProductJsonLd(product: ProductDetailDto) {
  const productPath = `/product/${product.slug}`;
  const images = Array.from(
    new Set([product.mainImage, ...product.images.map((image) => image.url)])
  ).map((image) => absoluteUrl(image));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    brand: {
      "@type": "Brand",
      name: siteConfig.name
    },
    category: product.category.name,
    description: product.seoDescription ?? product.shortDescription,
    image: images,
    material: product.materialOptions,
    name: product.title,
    offers: {
      "@type": "Offer",
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      price: product.price.toFixed(2),
      priceCurrency: "RUB",
      url: absoluteUrl(productPath)
    },
    sku: product.id,
    url: absoluteUrl(productPath)
  };
}
