import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { getCategories } from "./category.service";
import type {
  CatalogFilterOptionsDto,
  CatalogProductQuery,
  ProductDetailDto,
  ProductImageDto,
  ProductListItemDto,
  ProductListResponseDto
} from "./catalog.types";

export { getCategories };

const productListSelect = {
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

const productDetailSelect = {
  ...productListSelect,
  description: true,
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
  }
} satisfies Prisma.ProductSelect;

type ProductListRecord = Prisma.ProductGetPayload<{
  select: typeof productListSelect;
}>;

type ProductDetailRecord = Prisma.ProductGetPayload<{
  select: typeof productDetailSelect;
}>;

function decimalToNumber(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

function mapProductListItem(product: ProductListRecord): ProductListItemDto {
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

function mapProductImage(image: ProductImageDto): ProductImageDto {
  return image;
}

function mapProductDetail(product: ProductDetailRecord): ProductDetailDto {
  return {
    ...mapProductListItem(product),
    description: product.description,
    images: product.images.map(mapProductImage)
  };
}

function getUniqueSortedOptions(items: string[][]) {
  return Array.from(new Set(items.flat())).sort((first, second) =>
    first.localeCompare(second, "ru")
  );
}

export function buildProductWhere(query: CatalogProductQuery): Prisma.ProductWhereInput {
  const price: Prisma.DecimalFilter<"Product"> = {};
  const where: Prisma.ProductWhereInput = {
    isPublished: true
  };

  const categorySlugs = query.categorySlugs?.length ? query.categorySlugs : query.categorySlug ? [query.categorySlug] : [];
  const materials = query.materials?.length ? query.materials : query.material ? [query.material] : [];
  const colors = query.colors?.length ? query.colors : query.color ? [query.color] : [];

  if (categorySlugs.length) {
    where.category = {
      slug: { in: categorySlugs }
    };
  }

  if (typeof query.inStock === "boolean") {
    where.inStock = query.inStock;
  }

  if (materials.length) {
    where.materialOptions = {
      hasSome: materials
    };
  }

  if (colors.length) {
    where.colorOptions = {
      hasSome: colors
    };
  }

  if (typeof query.minPrice === "number") {
    price.gte = query.minPrice;
  }

  if (typeof query.maxPrice === "number") {
    price.lte = query.maxPrice;
  }

  if (Object.keys(price).length > 0) {
    where.price = price;
  }

  if (query.search) {
    where.title = {
      contains: query.search,
      mode: "insensitive"
    };
  }

  return where;
}

function buildProductOrderBy(
  sort: CatalogProductQuery["sort"]
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }, { title: "asc" }];
    case "price-desc":
      return [{ price: "desc" }, { title: "asc" }];
    case "title-asc":
      return [{ title: "asc" }];
    case "title-desc":
      return [{ title: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }];
    case "featured":
    default:
      return [{ isFeatured: "desc" }, { createdAt: "desc" }];
  }
}

export async function getCatalogFilterOptions(): Promise<CatalogFilterOptionsDto> {
  const [products, prices] = await Promise.all([prisma.product.findMany({
    select: {
      colorOptions: true,
      materialOptions: true
    },
    where: {
      isPublished: true
    }
  }), prisma.product.aggregate({ where: { isPublished: true }, _min: { price: true }, _max: { price: true } })]);

  return {
    colors: getUniqueSortedOptions(products.map((product) => product.colorOptions)),
    materials: getUniqueSortedOptions(
      products.map((product) => product.materialOptions)
    ),
    minPrice: prices._min.price === null ? null : Number(prices._min.price),
    maxPrice: prices._max.price === null ? null : Number(prices._max.price)
  };
}

export async function getProducts(
  query: CatalogProductQuery
): Promise<ProductListResponseDto> {
  const bounds = await prisma.product.aggregate({ where: { isPublished: true }, _min: { price: true }, _max: { price: true } });
  const lower = bounds._min.price === null ? null : Number(bounds._min.price);
  const upper = bounds._max.price === null ? null : Number(bounds._max.price);
  if ((query.minPrice !== undefined && (!Number.isFinite(query.minPrice) || query.minPrice < 0)) ||
      (query.maxPrice !== undefined && (!Number.isFinite(query.maxPrice) || query.maxPrice < 0))) {
    throw new BadRequestError("Некорректная цена", { field: "price" });
  }
  const bounded = lower === null || upper === null ? query : {
    ...query,
    minPrice: query.minPrice === undefined ? undefined : Math.max(lower, Math.min(upper, query.minPrice)),
    maxPrice: query.maxPrice === undefined ? undefined : Math.max(lower, Math.min(upper, query.maxPrice))
  };
  if (bounded.minPrice !== undefined && bounded.maxPrice !== undefined && bounded.minPrice > bounded.maxPrice) {
    throw new BadRequestError("Цена «от» не может быть больше цены «до»", { field: "price" });
  }
  const where = buildProductWhere(bounded);
  const totalItems = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const skip = (page - 1) * query.pageSize;

  const products = await prisma.product.findMany({
    orderBy: buildProductOrderBy(query.sort),
    select: productListSelect,
    skip,
    take: query.pageSize,
    where
  });

  return {
    items: products.map(mapProductListItem),
    pagination: {
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
      page,
      pageSize: query.pageSize,
      totalItems,
      totalPages
    }
  };
}

export async function searchCatalogProducts(
  query: string,
  take = 24
): Promise<ProductListItemDto[]> {
  const normalizedQuery = query.trim();
  const materialQueries = Array.from(
    new Set([
      normalizedQuery,
      normalizedQuery.toLowerCase(),
      normalizedQuery.toUpperCase()
    ])
  );

  const products = await prisma.product.findMany({
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    select: productListSelect,
    take,
    where: {
      isPublished: true,
      OR: [
        {
          title: {
            contains: normalizedQuery,
            mode: "insensitive"
          }
        },
        {
          shortDescription: {
            contains: normalizedQuery,
            mode: "insensitive"
          }
        },
        {
          description: {
            contains: normalizedQuery,
            mode: "insensitive"
          }
        },
        {
          category: {
            name: {
              contains: normalizedQuery,
              mode: "insensitive"
            }
          }
        },
        {
          materialOptions: {
            hasSome: materialQueries
          }
        }
      ]
    }
  });

  return products.map(mapProductListItem);
}

export async function getProductBySlug(slug: string): Promise<ProductDetailDto> {
  const product = await prisma.product.findFirst({
    select: productDetailSelect,
    where: {
      isPublished: true,
      slug
    }
  });

  if (!product) {
    throw new NotFoundError("Product not found", { slug });
  }

  return mapProductDetail(product);
}
