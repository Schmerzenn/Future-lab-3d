import { BadRequestError } from "@/lib/errors";
import {
  normalizeEmail,
  readFormString,
  readOptionalFormString
} from "@/lib/validation";
import { isFilledFile } from "@/features/uploads/upload.service";

export type UpdateAccountProfileInput = {
  email: string;
  imageFile: File | null;
  name: string;
  phone: string | null;
};

function normalizePhone(value: string | null) {
  if (!value) {
    return null;
  }

  const normalizedPhone = value.replace(/[^\d+]/g, "");

  if (normalizedPhone.length < 10 || normalizedPhone.length > 16) {
    throw new BadRequestError("Телефон указан некорректно", {
      field: "phone"
    });
  }

  return value;
}

export function parseUpdateAccountProfileFormData(
  formData: FormData
): UpdateAccountProfileInput {
  const imageFile = formData.get("imageFile");

  return {
    email: normalizeEmail(
      readFormString(formData, "email", {
        max: 120,
        min: 5
      })
    ),
    imageFile: isFilledFile(imageFile) ? imageFile : null,
    name: readFormString(formData, "name", {
      max: 80,
      min: 2
    }),
    phone: normalizePhone(
      readOptionalFormString(formData, "phone", {
        max: 30
      })
    )
  };
}
