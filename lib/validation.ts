import { BadRequestError } from "@/lib/errors";
import { sanitizeEmail, sanitizeUserString } from "@/lib/sanitize";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type StringOptions = {
  max: number;
  min?: number;
  preserveNewlines?: boolean;
};

type NumberOptions = {
  max: number;
  min?: number;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readRecord(value: unknown, field = "body") {
  if (!isRecord(value)) {
    throw new BadRequestError(`${field} must be an object`, { field });
  }

  return value;
}

function normalizeString(value: string, options: StringOptions) {
  return sanitizeUserString(value, {
    preserveNewlines: options.preserveNewlines
  });
}

function validateString(value: string, field: string, options: StringOptions) {
  const normalizedValue = normalizeString(value, options);

  if (!normalizedValue) {
    throw new BadRequestError(`${field} is required`, { field });
  }

  if (options.min && normalizedValue.length < options.min) {
    throw new BadRequestError(`${field} is too short`, { field });
  }

  if (normalizedValue.length > options.max) {
    throw new BadRequestError(`${field} is too long`, { field });
  }

  return normalizedValue;
}

export function readString(
  record: Record<string, unknown>,
  field: string,
  options: StringOptions
) {
  const value = record[field];

  if (typeof value !== "string") {
    throw new BadRequestError(`${field} is required`, { field });
  }

  return validateString(value, field, options);
}

export function readOptionalString(
  record: Record<string, unknown>,
  field: string,
  options: Omit<StringOptions, "min">
) {
  const value = record[field];

  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new BadRequestError(`${field} must be a string`, { field });
  }

  const normalizedValue = normalizeString(value, options);

  if (!normalizedValue) {
    return null;
  }

  if (normalizedValue.length > options.max) {
    throw new BadRequestError(`${field} is too long`, { field });
  }

  return normalizedValue;
}

export function readFormString(
  formData: FormData,
  field: string,
  options: StringOptions
) {
  const value = formData.get(field);

  if (typeof value !== "string") {
    throw new BadRequestError(`${field} is required`, { field });
  }

  return validateString(value, field, options);
}

export function readOptionalFormString(
  formData: FormData,
  field: string,
  options: Omit<StringOptions, "min">
) {
  const value = formData.get(field);

  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new BadRequestError(`${field} must be a string`, { field });
  }

  const normalizedValue = normalizeString(value, options);

  if (!normalizedValue) {
    return null;
  }

  if (normalizedValue.length > options.max) {
    throw new BadRequestError(`${field} is too long`, { field });
  }

  return normalizedValue;
}

export function normalizeEmail(value: string, field = "email") {
  const normalizedEmail = sanitizeEmail(value);

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw new BadRequestError(`${field} has invalid format`, { field });
  }

  return normalizedEmail;
}

export function readBooleanFormValue(formData: FormData, field: string) {
  const value = formData.get(field);

  return value === "on" || value === "true" || value === "1";
}

export function readNumberFromFormData(
  formData: FormData,
  field: string,
  options: NumberOptions & {
    required: true;
  }
): number;
export function readNumberFromFormData(
  formData: FormData,
  field: string,
  options: NumberOptions & {
    required?: false;
  }
): number | null;
export function readNumberFromFormData(
  formData: FormData,
  field: string,
  options: NumberOptions & {
    required?: boolean;
  }
) {
  const rawValue = formData.get(field);

  if (rawValue === null || rawValue === undefined || rawValue === "") {
    if (options.required) {
      throw new BadRequestError(`${field} is required`, { field });
    }

    return null;
  }

  if (typeof rawValue !== "string") {
    throw new BadRequestError(`${field} must be a number`, { field });
  }

  const value = Number(sanitizeUserString(rawValue).replace(",", "."));
  const min = options.min ?? 0;

  if (!Number.isFinite(value) || value < min || value > options.max) {
    throw new BadRequestError(`${field} has invalid value`, { field });
  }

  return Math.round(value * 100) / 100;
}

export function readIntegerFromValue(
  value: unknown,
  field: string,
  options: NumberOptions
) {
  const min = options.min ?? 1;

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > options.max
  ) {
    throw new BadRequestError(
      `${field} must be an integer from ${min} to ${options.max}`,
      { field }
    );
  }

  return value;
}

export function readIntegerFromString(
  value: string,
  field: string,
  options: NumberOptions
) {
  const min = options.min ?? 1;
  const parsedValue = Number(value);

  if (
    !Number.isInteger(parsedValue) ||
    parsedValue < min ||
    parsedValue > options.max
  ) {
    throw new BadRequestError(
      `${field} must be an integer from ${min} to ${options.max}`,
      { field }
    );
  }

  return parsedValue;
}

export function assertAllowedString<T extends string>(
  value: string,
  allowedValues: Iterable<T>,
  field: string,
  message = `${field} is unsupported`
) {
  const values = Array.from(allowedValues);

  if (!values.includes(value as T)) {
    throw new BadRequestError(message, {
      allowedValues: values,
      field
    });
  }

  return value as T;
}

export function normalizeSlug(value: string, field = "slug") {
  const slug = sanitizeUserString(value).toLowerCase();

  if (!SLUG_PATTERN.test(slug)) {
    throw new BadRequestError(
      `${field} must contain lowercase latin letters, digits and hyphens`,
      { field }
    );
  }

  return slug;
}

export function readDelimitedStrings(
  value: string | null,
  field: string,
  options: {
    itemMax: number;
  }
) {
  if (!value) {
    throw new BadRequestError(`${field} is required`, { field });
  }

  const items = Array.from(
    new Set(
      value
        .split(/[\n,;]+/)
        .map((item) => sanitizeUserString(item))
        .filter(Boolean)
    )
  );

  if (items.length === 0) {
    throw new BadRequestError(`${field} is required`, { field });
  }

  if (items.some((item) => item.length > options.itemMax)) {
    throw new BadRequestError(`${field} option is too long`, { field });
  }

  return items;
}

export function normalizeLocalImagePath(value: string | null, field: string) {
  if (!value) {
    return null;
  }

  const imagePath = sanitizeUserString(value);

  if (
    imagePath.length > 300 ||
    !imagePath.startsWith("/") ||
    imagePath.startsWith("//")
  ) {
    throw new BadRequestError(`${field} must be a local image path`, { field });
  }

  return imagePath;
}

export function getFileExtension(fileName: string) {
  const cleanName = sanitizeUserString(fileName).split(/[?#]/)[0] ?? "";
  const lastDotIndex = cleanName.lastIndexOf(".");

  if (lastDotIndex <= 0 || lastDotIndex === cleanName.length - 1) {
    return "";
  }

  return cleanName.slice(lastDotIndex).toLowerCase();
}

export function hasAllowedFileExtension(
  value: string,
  allowedExtensions: readonly string[]
) {
  return allowedExtensions.includes(getFileExtension(value));
}

export function assertAllowedFileExtension(
  value: string,
  allowedExtensions: readonly string[],
  field: string,
  message = "Unsupported file type"
) {
  if (!hasAllowedFileExtension(value, allowedExtensions)) {
    throw new BadRequestError(message, {
      allowedExtensions,
      field
    });
  }
}

export function assertFileSize(file: File, field: string, maxSizeMb: number) {
  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new BadRequestError("File is too large", {
      field,
      maxSizeMb
    });
  }
}

export async function readJsonRequest(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new BadRequestError("Request body must be valid JSON");
  }
}
