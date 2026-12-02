import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { saveUploadedImage, saveUploadedImages } from "@/features/uploads/upload.service";
import type {
  AdminProductFilesInput,
  AdminProductInput
} from "./product.validation";

const adminProductSelect = {
  _count: {
    select: {
      orderItems: true,
      wishlistItems: true
    }
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true
    }
  },
  categoryId: true,
  colorOptions: true,
  createdAt: true,
  description: true,
  id: true,
  images: {
    orderBy: {
      sortOrder: "asc"
    },
    select: {
      alt: true,
      id: true,
      sortOrder: true,
      url: true
    }
  },
  inStock: true,
  isFeatured: true,
  isPublished: true,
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
  title: true,
  updatedAt: true
} satisfies Prisma.ProductSelect;

type AdminProductRecord = Prisma.ProductGetPayload<{
  select: typeof adminProductSelect;
}>;

export type AdminProductDto = {
  category: {
    id: string;
    name: string;
    slug: string;
  };
  categoryId: string;
  colorOptions: string[];
  createdAt: string;
  description: string;
  id: string;
  images: {
    alt: string | null;
    id: string;
    sortOrder: number;
    url: string;
  }[];
  inStock: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  mainImage: string;
  materialOptions: string[];
  oldPrice: number | null;
  orderItemCount: number;
  price: number;
  printTimeHours: number;
  seoDescription: string | null;
  seoTitle: string | null;
  shortDescription: string;
  sizeOptions: string[];
  slug: string;
  title: string;
  updatedAt: string;
  wishlistItemCount: number;
};

function decimalToNumber(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

function mapAdminProduct(product: AdminProductRecord): AdminProductDto {
  return {
    category: product.category,
    categoryId: product.categoryId,
    colorOptions: product.colorOptions,
    createdAt: product.createdAt.toISOString(),
    description: product.description,
    id: product.id,
    images: product.images,
    inStock: product.inStock,
    isFeatured: product.isFeatured,
    isPublished: product.isPublished,
    mainImage: product.mainImage,
    materialOptions: product.materialOptions,
    oldPrice: decimalToNumber(product.oldPrice),
    orderItemCount: product._count.orderItems,
    price: Number(product.price),
    printTimeHours: product.printTimeHours,
    seoDescription: product.seoDescription,
    seoTitle: product.seoTitle,
    shortDescription: product.shortDescription,
    sizeOptions: product.sizeOptions,
    slug: product.slug,
    title: product.title,
    updatedAt: product.updatedAt.toISOString(),
    wishlistItemCount: product._count.wishlistItems
  };
}

async function assertUniqueSlug(slug: string, excludeId?: string) {
  const product = await prisma.product.findUnique({
    select: {
      id: true
    },
    where: {
      slug
    }
  });

  if (product && product.id !== excludeId) {
    throw new BadRequestError("Product slug already exists", {
      field: "slug"
    });
  }
}

async function assertCategoryExists(categoryId: string) {
  const category = await prisma.category.findUnique({
    select: {
      id: true
    },
    where: {
      id: categoryId
    }
  });

  if (!category) {
    throw new BadRequestError("Category does not exist", {
      field: "categoryId"
    });
  }
}

async function resolveProductImages(
  input: AdminProductInput,
  files: AdminProductFilesInput,
  existingMainImage?: string
) {
  const mainImage = files.mainImageFile
    ? await saveUploadedImage(files.mainImageFile, "mainImageFile")
    : input.mainImageUrl ?? existingMainImage ?? null;

  if (!mainImage) {
    throw new BadRequestError("Main image is required", {
      field: "mainImageFile"
    });
  }

  const uploadedGalleryUrls = await saveUploadedImages(
    files.galleryFiles,
    "galleryImages"
  );
  const galleryUrlCandidates = [
    ...(input.mainImageUrl ? [input.mainImageUrl] : []),
    ...files.galleryImageUrls,
    ...uploadedGalleryUrls
  ];
  const galleryUrls = Array.from(new Set(galleryUrlCandidates)).filter(
    (url) => url !== mainImage
  );

  return {
    galleryUrls,
    mainImage
  };
}

export async function getAdminProducts(): Promise<AdminProductDto[]> {
  const products = await prisma.product.findMany({
    orderBy: {
      updatedAt: "desc"
    },
    select: adminProductSelect
  });

  return products.map(mapAdminProduct);
}

export async function findAdminProductById(id: string) {
  const product = await prisma.product.findUnique({
    select: adminProductSelect,
    where: {
      id
    }
  });

  return product ? mapAdminProduct(product) : null;
}

export async function getAdminProductById(id: string) {
  const product = await findAdminProductById(id);

  if (!product) {
    throw new NotFoundError("Product not found", { id });
  }

  return product;
}

export async function createAdminProduct(
  input: AdminProductInput,
  files: AdminProductFilesInput
) {
  await assertUniqueSlug(input.slug);
  await assertCategoryExists(input.categoryId);

  const { galleryUrls, mainImage } = await resolveProductImages(input, files);

  const product = await prisma.product.create({
    data: {
      categoryId: input.categoryId,
      colorOptions: input.colorOptions,
      description: input.description,
      inStock: input.inStock,
      isFeatured: input.isFeatured,
      isPublished: input.isPublished,
      mainImage,
      materialOptions: input.materialOptions,
      oldPrice: input.oldPrice,
      price: input.price,
      printTimeHours: input.printTimeHours,
      seoDescription: input.seoDescription,
      seoTitle: input.seoTitle,
      shortDescription: input.shortDescription,
      sizeOptions: input.sizeOptions,
      slug: input.slug,
      title: input.title,
      images: {
        create: galleryUrls.map((url, index) => ({
          alt: input.title,
          sortOrder: index,
          url
        }))
      }
    },
    select: adminProductSelect
  });

  return mapAdminProduct(product);
}

export async function updateAdminProduct(
  id: string,
  input: AdminProductInput,
  files: AdminProductFilesInput
) {
  const existingProduct = await getAdminProductById(id);

  await assertUniqueSlug(input.slug, id);
  await assertCategoryExists(input.categoryId);

  const { galleryUrls, mainImage } = await resolveProductImages(
    input,
    files,
    existingProduct.mainImage
  );
  const nextSortOrder = existingProduct.images.length;

  const product = await prisma.product.update({
    data: {
      categoryId: input.categoryId,
      colorOptions: input.colorOptions,
      description: input.description,
      inStock: input.inStock,
      isFeatured: input.isFeatured,
      isPublished: input.isPublished,
      mainImage,
      materialOptions: input.materialOptions,
      oldPrice: input.oldPrice,
      price: input.price,
      printTimeHours: input.printTimeHours,
      seoDescription: input.seoDescription,
      seoTitle: input.seoTitle,
      shortDescription: input.shortDescription,
      sizeOptions: input.sizeOptions,
      slug: input.slug,
      title: input.title,
      images: {
        create: galleryUrls.map((url, index) => ({
          alt: input.title,
          sortOrder: nextSortOrder + index,
          url
        }))
      }
    },
    select: adminProductSelect,
    where: {
      id
    }
  });

  return mapAdminProduct(product);
}

export async function deleteAdminProduct(id: string) {
  const product = await getAdminProductById(id);

  if (product.orderItemCount > 0) {
    throw new BadRequestError("Product has orders and cannot be deleted safely", {
      field: "product",
      orderItemCount: product.orderItemCount
    });
  }

  await prisma.product.delete({
    where: {
      id
    }
  });

  return product;
}
