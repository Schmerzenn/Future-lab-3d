export type CatalogSort =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "title-asc"
  | "title-desc";

export type CatalogProductQuery = {
  categorySlug?: string;
  categorySlugs?: string[];
  color?: string;
  colors?: string[];
  inStock?: boolean;
  material?: string;
  materials?: string[];
  maxPrice?: number;
  minPrice?: number;
  page: number;
  pageSize: number;
  search?: string;
  sort: CatalogSort;
};

export type CategoryDto = {
  description: string | null;
  id: string;
  image: string | null;
  name: string;
  seoDescription: string | null;
  seoTitle: string | null;
  slug: string;
};

export type ProductImageDto = {
  alt: string | null;
  id: string;
  sortOrder: number;
  url: string;
};

export type ProductCategoryDto = {
  name: string;
  slug: string;
};

export type ProductListItemDto = {
  category: ProductCategoryDto;
  colorOptions: string[];
  id: string;
  inStock: boolean;
  isFeatured: boolean;
  mainImage: string;
  materialOptions: string[];
  oldPrice: number | null;
  price: number;
  printTimeHours: number;
  seoDescription: string | null;
  seoTitle: string | null;
  shortDescription: string;
  sizeOptions: string[];
  slug: string;
  title: string;
};

export type ProductDetailDto = ProductListItemDto & {
  description: string;
  images: ProductImageDto[];
};

export type PaginationDto = {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type ProductListResponseDto = {
  items: ProductListItemDto[];
  pagination: PaginationDto;
};

export type CatalogFilterOptionsDto = {
  colors: string[];
  materials: string[];
  minPrice: number | null;
  maxPrice: number | null;
};
