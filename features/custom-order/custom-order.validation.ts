import { BadRequestError } from "@/lib/errors";
import { isFilledFile } from "@/features/uploads/upload.service";
import { INFILL_OPTIONS, isModelUnit, type InfillPercent, type ModelUnit } from "@/features/model-configurator/print-settings.types";
import {
  CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS,
  CUSTOM_ORDER_COLOR_OPTIONS,
  CUSTOM_ORDER_MAX_MODEL_SIZE_MB,
  CUSTOM_ORDER_MATERIAL_OPTIONS
} from "./custom-order.constants";
import {
  assertAllowedFileExtension,
  assertAllowedString,
  assertFileSize,
  hasAllowedFileExtension,
  normalizeEmail,
  readFormString,
  readIntegerFromString,
  readOptionalFormString
} from "@/lib/validation";

export type CreateCustomOrderInput = {
  color: string;
  comment: string | null;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  fileUrl: string | null;
  material: string;
  infillPercent: InfillPercent;
  scalePercent: number;
  quantity: number;
  modelUnit?: ModelUnit;
};

export type CreateCustomOrderFiles = {
  modelFile: File | null;
};

const MATERIAL_VALUES = new Set<string>(CUSTOM_ORDER_MATERIAL_OPTIONS);
const COLOR_VALUES = new Set<string>(CUSTOM_ORDER_COLOR_OPTIONS);

function assertAllowedOption(value: string, allowedValues: Set<string>, field: string) {
  assertAllowedString(value, allowedValues, field, `${field} is unsupported`);
}

function readQuantity(formData: FormData) {
  const value = readFormString(formData, "quantity", {
    max: 3
  });

  return readIntegerFromString(value, "quantity", {
    max: 99,
    min: 1
  });
}

function readInfill(formData: FormData): InfillPercent {
  const raw = readOptionalFormString(formData, "infillPercent", { max: 3 }) ?? "20";
  const value = readIntegerFromString(raw, "infillPercent", { min: 10, max: 100 });
  if (!INFILL_OPTIONS.some((option) => option === value)) {
    throw new BadRequestError("Unsupported infillPercent", { field: "infillPercent" });
  }
  return value as InfillPercent;
}

function readScale(formData: FormData) {
  const raw = readOptionalFormString(formData, "scalePercent", { max: 3 }) ?? "100";
  return readIntegerFromString(raw, "scalePercent", { min: 50, max: 200 });
}

function readFileUrl(formData: FormData) {
  const value = readOptionalFormString(formData, "fileUrl", {
    max: 500
  });

  if (!value) {
    return null;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new BadRequestError("fileUrl must be a valid URL", {
      field: "fileUrl"
    });
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new BadRequestError("fileUrl must use http or https", {
      field: "fileUrl"
    });
  }

  if (!hasAllowedFileExtension(url.pathname, CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS)) {
    throw new BadRequestError("fileUrl must point to STL, OBJ or 3MF file", {
      allowedExtensions: CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS,
      field: "fileUrl"
    });
  }

  return url.toString();
}

function readModelFile(formData: FormData) {
  const value = formData.get("modelFile");

  if (value instanceof File && value.name && value.size === 0) {
    throw new BadRequestError("Model file is empty", { field: "modelFile" });
  }

  return isFilledFile(value) ? value : null;
}

function assertModelFile(file: File) {
  assertAllowedFileExtension(
    file.name,
    CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS,
    "modelFile",
    "Unsupported model file type"
  );
  assertFileSize(file, "modelFile", CUSTOM_ORDER_MAX_MODEL_SIZE_MB);
}

export function parseCreateCustomOrderFormData(formData: FormData) {
  const customerEmail = readFormString(formData, "customerEmail", {
    max: 120,
    min: 5
  });

  const material = readFormString(formData, "material", {
    max: 80
  });
  const color = readFormString(formData, "color", {
    max: 80
  });
  const fileUrl = readFileUrl(formData);
  const modelFile = readModelFile(formData);
  const modelUnitRaw = readOptionalFormString(formData, "modelUnit", { max: 2 }) ?? "mm";
  if (!isModelUnit(modelUnitRaw)) throw new BadRequestError("Unsupported model unit", { field: "modelUnit" });
  // Client estimate is intentionally ignored; the server derives its own advisory amount.
  readOptionalFormString(formData, "preliminaryEstimateRub", { max: 20 });

  assertAllowedOption(material, MATERIAL_VALUES, "material");
  assertAllowedOption(color, COLOR_VALUES, "color");

  if (modelFile) {
    assertModelFile(modelFile);
  }

  if (!modelFile && !fileUrl) {
    throw new BadRequestError("modelFile or fileUrl is required", {
      field: "modelFile"
    });
  }

  return {
    files: {
      modelFile
    } satisfies CreateCustomOrderFiles,
    input: {
      color,
      comment: readOptionalFormString(formData, "comment", {
        max: 1000,
        preserveNewlines: true
      }),
      customerEmail: normalizeEmail(customerEmail, "customerEmail"),
      customerName: readFormString(formData, "customerName", {
        max: 80,
        min: 2
      }),
      customerPhone: readFormString(formData, "customerPhone", {
        max: 30,
        min: 7
      }),
      fileUrl,
      material,
      modelUnit: modelUnitRaw,
      infillPercent: readInfill(formData),
      scalePercent: readScale(formData),
      quantity: readQuantity(formData)
    } satisfies CreateCustomOrderInput
  };
}
