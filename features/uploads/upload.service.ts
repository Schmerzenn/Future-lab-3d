import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BadRequestError } from "@/lib/errors";
import { assertFileSize } from "@/lib/validation";
import { savePrivateModelFile } from "./private-model.storage";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"]
]);

export function isFilledFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof File !== "undefined" &&
    value instanceof File &&
    value.size > 0 &&
    value.name.length > 0
  );
}

function assertSupportedImage(file: File, field: string) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new BadRequestError("Unsupported image file type", {
      allowedTypes: Array.from(ALLOWED_IMAGE_TYPES.keys()),
      field
    });
  }

  assertFileSize(file, field, MAX_IMAGE_SIZE / 1024 / 1024);
}


async function saveUploadedImageToDirectory(
  file: File,
  field: string,
  directoryName: string
) {
  assertSupportedImage(file, field);

  const extension = ALLOWED_IMAGE_TYPES.get(file.type);
  const fileName = `${randomUUID()}.${extension}`;
  const uploadDirectory = path.join(
    process.cwd(),
    "public",
    "uploads",
    directoryName
  );

  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(
    path.join(uploadDirectory, fileName),
    Buffer.from(await file.arrayBuffer())
  );

  return `/uploads/${directoryName}/${fileName}`;
}

export async function saveUploadedImage(file: File, field: string) {
  return saveUploadedImageToDirectory(file, field, "products");
}

export async function saveUploadedCategoryImage(file: File, field: string) {
  return saveUploadedImageToDirectory(file, field, "categories");
}

export async function saveUploadedAvatarImage(file: File, field: string) {
  return saveUploadedImageToDirectory(file, field, "avatars");
}

export async function saveUploadedImages(files: File[], field: string) {
  const urls: string[] = [];

  for (const file of files) {
    urls.push(await saveUploadedImage(file, field));
  }

  return urls;
}

export async function saveUploadedModelFile(file: File, field: string) {
  return savePrivateModelFile(file, field);
}
