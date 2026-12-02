import {
  normalizeLocalImagePath,
  normalizeSlug,
  readFormString,
  readOptionalFormString,
  readOptionalString,
  readRecord,
  readString
} from "@/lib/validation";
import { isFilledFile } from "@/features/uploads/upload.service";

export type AdminCategoryInput = {
  description: string | null;
  image: string | null;
  name: string;
  seoDescription: string | null;
  seoTitle: string | null;
  slug: string;
};

export type AdminCategoryFilesInput = {
  imageFile: File | null;
};

function readSlug(record: Record<string, unknown>) {
  const slug = readString(record, "slug", {
    max: 80,
    min: 3
  });

  return normalizeSlug(slug);
}

export function parseAdminCategoryPayload(payload: unknown): AdminCategoryInput {
  const record = readRecord(payload);

  return {
    description: readOptionalString(record, "description", { max: 1000 }),
    image: normalizeLocalImagePath(
      readOptionalString(record, "image", { max: 300 }),
      "image"
    ),
    name: readString(record, "name", {
      max: 80,
      min: 2
    }),
    seoDescription: readOptionalString(record, "seoDescription", { max: 180 }),
    seoTitle: readOptionalString(record, "seoTitle", { max: 120 }),
    slug: readSlug(record)
  };
}

function readFile(formData: FormData, field: string) {
  const value = formData.get(field);

  return isFilledFile(value) ? value : null;
}

function readFormSlug(formData: FormData) {
  const slug = readFormString(formData, "slug", {
    max: 80,
    min: 3
  });

  return normalizeSlug(slug);
}

export function parseAdminCategoryFormData(formData: FormData) {
  const imageFile = readFile(formData, "imageFile");

  return {
    files: {
      imageFile
    },
    input: {
      description: readOptionalFormString(formData, "description", {
        max: 1000
      }),
      image: imageFile
        ? null
        : normalizeLocalImagePath(
            readOptionalFormString(formData, "image", { max: 300 }),
            "image"
          ),
      name: readFormString(formData, "name", {
        max: 80,
        min: 2
      }),
      seoDescription: readOptionalFormString(formData, "seoDescription", {
        max: 180
      }),
      seoTitle: readOptionalFormString(formData, "seoTitle", { max: 120 }),
      slug: readFormSlug(formData)
    }
  };
}
