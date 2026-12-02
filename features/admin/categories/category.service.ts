import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { saveUploadedCategoryImage } from "@/features/uploads/upload.service";
import type {
  AdminCategoryFilesInput,
  AdminCategoryInput
} from "./category.validation";

const adminCategorySelect = {
  _count: {
    select: {
      products: true
    }
  },
  createdAt: true,
  description: true,
  id: true,
  image: true,
  name: true,
  seoDescription: true,
  seoTitle: true,
  slug: true,
  updatedAt: true
} satisfies Prisma.CategorySelect;

type AdminCategoryRecord = Prisma.CategoryGetPayload<{
  select: typeof adminCategorySelect;
}>;

export type AdminCategoryDto = {
  createdAt: string;
  description: string | null;
  id: string;
  image: string | null;
  name: string;
  productCount: number;
  seoDescription: string | null;
  seoTitle: string | null;
  slug: string;
  updatedAt: string;
};

function mapAdminCategory(category: AdminCategoryRecord): AdminCategoryDto {
  return {
    createdAt: category.createdAt.toISOString(),
    description: category.description,
    id: category.id,
    image: category.image,
    name: category.name,
    productCount: category._count.products,
    seoDescription: category.seoDescription,
    seoTitle: category.seoTitle,
    slug: category.slug,
    updatedAt: category.updatedAt.toISOString()
  };
}

async function assertUniqueSlug(slug: string, excludeId?: string) {
  const category = await prisma.category.findUnique({
    select: {
      id: true
    },
    where: {
      slug
    }
  });

  if (category && category.id !== excludeId) {
    throw new BadRequestError("Category slug already exists", {
      field: "slug"
    });
  }
}

async function resolveCategoryImage(
  input: AdminCategoryInput,
  files: AdminCategoryFilesInput,
  existingImage?: string | null
) {
  if (files.imageFile) {
    return saveUploadedCategoryImage(files.imageFile, "imageFile");
  }

  return input.image ?? existingImage ?? null;
}

export async function getAdminCategories(): Promise<AdminCategoryDto[]> {
  const categories = await prisma.category.findMany({
    orderBy: {
      name: "asc"
    },
    select: adminCategorySelect
  });

  return categories.map(mapAdminCategory);
}

export async function findAdminCategoryById(id: string) {
  const category = await prisma.category.findUnique({
    select: adminCategorySelect,
    where: {
      id
    }
  });

  return category ? mapAdminCategory(category) : null;
}

export async function getAdminCategoryById(id: string) {
  const category = await findAdminCategoryById(id);

  if (!category) {
    throw new NotFoundError("Category not found", { id });
  }

  return category;
}

export async function createAdminCategory(
  input: AdminCategoryInput,
  files: AdminCategoryFilesInput
) {
  await assertUniqueSlug(input.slug);
  const image = await resolveCategoryImage(input, files);

  const category = await prisma.category.create({
    data: {
      ...input,
      image
    },
    select: adminCategorySelect
  });

  return mapAdminCategory(category);
}

export async function updateAdminCategory(
  id: string,
  input: AdminCategoryInput,
  files: AdminCategoryFilesInput
) {
  const existingCategory = await getAdminCategoryById(id);
  await assertUniqueSlug(input.slug, id);
  const image = await resolveCategoryImage(
    input,
    files,
    existingCategory.image
  );

  const category = await prisma.category.update({
    data: {
      ...input,
      image
    },
    select: adminCategorySelect,
    where: {
      id
    }
  });

  return mapAdminCategory(category);
}

export async function deleteAdminCategory(id: string) {
  const category = await getAdminCategoryById(id);

  if (category.productCount > 0) {
    throw new BadRequestError("Category has products and cannot be deleted safely", {
      field: "category",
      productCount: category.productCount
    });
  }

  await prisma.category.delete({
    where: {
      id
    }
  });

  return category;
}
