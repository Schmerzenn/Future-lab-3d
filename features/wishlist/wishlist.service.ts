import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors";
import type { ProductListItemDto } from "@/features/catalog/catalog.types";

const wishlistProductSelect = {
  category: {
    select: {
      name: true,
      slug: true
    }
  },
  colorOptions: true,
  id: true,
  inStock: true,
  isFeatured: true,
  mainImage: true,
  materialOptions: true,
  oldPrice: true,
  price: true,
  printTimeHours: true,
  seoDescription: true,
  seoTitle: true,
  shortDescription: true,
  sizeOptions: true,
  slug: true,
  title: true
} satisfies Prisma.ProductSelect;

type WishlistProductRecord = Prisma.ProductGetPayload<{
  select: typeof wishlistProductSelect;
}>;

export type WishlistToggleResult = {
  isWishlisted: boolean;
  productId: string;
};

function decimalToNumber(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

function mapWishlistProduct(product: WishlistProductRecord): ProductListItemDto {
  return {
    category: product.category,
    colorOptions: product.colorOptions,
    id: product.id,
    inStock: product.inStock,
    isFeatured: product.isFeatured,
    mainImage: product.mainImage,
    materialOptions: product.materialOptions,
    oldPrice: decimalToNumber(product.oldPrice),
    price: Number(product.price),
    printTimeHours: product.printTimeHours,
    seoDescription: product.seoDescription,
    seoTitle: product.seoTitle,
    shortDescription: product.shortDescription,
    sizeOptions: product.sizeOptions,
    slug: product.slug,
    title: product.title
  };
}

async function assertPublishedProduct(productId: string) {
  const product = await prisma.product.findFirst({
    select: {
      id: true
    },
    where: {
      id: productId,
      isPublished: true
    }
  });

  if (!product) {
    throw new NotFoundError("Product not found", { productId });
  }
}

export async function getWishlistedProductIds(
  userId: string | undefined,
  productIds: string[]
) {
  if (!userId || productIds.length === 0) {
    return [];
  }

  const items = await prisma.wishlistItem.findMany({
    select: {
      productId: true
    },
    where: {
      productId: {
        in: productIds
      },
      userId
    }
  });

  return items.map((item) => item.productId);
}

export async function isProductWishlisted(userId: string, productId: string) {
  const item = await prisma.wishlistItem.findUnique({
    select: {
      id: true
    },
    where: {
      userId_productId: {
        productId,
        userId
      }
    }
  });

  return Boolean(item);
}

export async function getWishlistCount(userId: string) {
  return prisma.wishlistItem.count({
    where: {
      product: {
        isPublished: true
      },
      userId
    }
  });
}

export async function getWishlistProducts(userId: string) {
  const items = await prisma.wishlistItem.findMany({
    orderBy: {
      createdAt: "desc"
    },
    select: {
      product: {
        select: wishlistProductSelect
      }
    },
    where: {
      product: {
        isPublished: true
      },
      userId
    }
  });

  return items.map((item) => mapWishlistProduct(item.product));
}

export async function toggleWishlistItem(
  userId: string,
  productId: string
): Promise<WishlistToggleResult> {
  await assertPublishedProduct(productId);

  const existingItem = await prisma.wishlistItem.findUnique({
    select: {
      id: true
    },
    where: {
      userId_productId: {
        productId,
        userId
      }
    }
  });

  if (existingItem) {
    await prisma.wishlistItem.delete({
      where: {
        id: existingItem.id
      }
    });

    return {
      isWishlisted: false,
      productId
    };
  }

  await prisma.wishlistItem.create({
    data: {
      productId,
      userId
    }
  });

  return {
    isWishlisted: true,
    productId
  };
}
