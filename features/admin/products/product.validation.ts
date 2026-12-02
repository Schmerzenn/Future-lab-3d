import { BadRequestError } from "@/lib/errors";
import { isFilledFile } from "@/features/uploads/upload.service";
import {
  normalizeLocalImagePath,
  normalizeSlug,
  readBooleanFormValue,
  readDelimitedStrings,
  readFormString,
  readIntegerFromString,
  readNumberFromFormData,
  readOptionalFormString
} from "@/lib/validation";

export type AdminProductInput = {
  categoryId: string;
  colorOptions: string[];
  description: string;
  inStock: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  mainImageUrl: string | null;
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

export type AdminProductFilesInput = {
  galleryFiles: File[];
  galleryImageUrls: string[];
  mainImageFile: File | null;
};

export type AdminProductFormPayload = {
  files: AdminProductFilesInput;
  input: AdminProductInput;
};

function readSlug(formData: FormData) {
  const slug = readFormString(formData, "slug", {
    max: 100,
    min: 3
  });

  return normalizeSlug(slug);
}

function readPositiveInteger(formData: FormData, field: string) {
  const value = readFormString(formData, field, {
    max: 4
  });

  return readIntegerFromString(value, field, {
    max: 1000,
    min: 1
  });
}

function splitOptions(value: string | null, field: string) {
  return readDelimitedStrings(value, field, { itemMax: 60 });
}

function splitImageUrls(value: string | null) {
  if (!value) {
    return [];
  }

  const urls = Array.from(
    new Set(
      value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );

  return urls.map((url) => {
    const imagePath = normalizeLocalImagePath(url, "galleryImageUrls");

    if (!imagePath) {
      throw new BadRequestError("galleryImageUrls has invalid value", {
        field: "galleryImageUrls"
      });
    }

    return imagePath;
  });
}

function readFile(formData: FormData, field: string) {
  const value = formData.get(field);

  return isFilledFile(value) ? value : null;
}

function readFiles(formData: FormData, field: string) {
  return formData.getAll(field).filter(isFilledFile);
}

export function parseAdminProductFormData(
  formData: FormData
): AdminProductFormPayload {
  const price = readNumberFromFormData(formData, "price", {
    max: 9999999,
    min: 0,
    required: true
  });

  if (price === null) {
    throw new BadRequestError("price is required", { field: "price" });
  }

  return {
    files: {
      galleryFiles: readFiles(formData, "galleryImages"),
      galleryImageUrls: splitImageUrls(
        readOptionalFormString(formData, "galleryImageUrls", { max: 2000 })
      ),
      mainImageFile: readFile(formData, "mainImageFile")
    },
    input: {
      categoryId: readFormString(formData, "categoryId", {
        max: 120,
        min: 1
      }),
      colorOptions: splitOptions(
        readOptionalFormString(formData, "colorOptions", { max: 1000 }),
        "colorOptions"
      ),
      description: readFormString(formData, "description", {
        max: 5000,
        min: 20,
        preserveNewlines: true
      }),
      inStock: readBooleanFormValue(formData, "inStock"),
      isFeatured: readBooleanFormValue(formData, "isFeatured"),
      isPublished: readBooleanFormValue(formData, "isPublished"),
      mainImageUrl: normalizeLocalImagePath(
        readOptionalFormString(formData, "mainImageUrl", { max: 300 }),
        "mainImageUrl"
      ),
      materialOptions: splitOptions(
        readOptionalFormString(formData, "materialOptions", { max: 1000 }),
        "materialOptions"
      ),
      oldPrice: readNumberFromFormData(formData, "oldPrice", {
        max: 9999999,
        min: 0,
        required: false
      }),
      price,
      printTimeHours: readPositiveInteger(formData, "printTimeHours"),
      seoDescription: readOptionalFormString(formData, "seoDescription", {
        max: 180
      }),
      seoTitle: readOptionalFormString(formData, "seoTitle", { max: 120 }),
      shortDescription: readFormString(formData, "shortDescription", {
        max: 240,
        min: 10
      }),
      sizeOptions: splitOptions(
        readOptionalFormString(formData, "sizeOptions", { max: 1000 }),
        "sizeOptions"
      ),
      slug: readSlug(formData),
      title: readFormString(formData, "title", {
        max: 120,
        min: 3
      })
    }
  };
}
