import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/features/admin/admin.auth";
import { createAdminCategory } from "@/features/admin/categories/category.service";
import {
  parseAdminCategoryFormData,
  parseAdminCategoryPayload
} from "@/features/admin/categories/category.validation";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function parseCategoryRequest(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    return parseAdminCategoryFormData(await request.formData());
  }

  return {
    files: {
      imageFile: null
    },
    input: parseAdminCategoryPayload(await readJsonRequest(request))
  };
}

export async function POST(request: Request) {
  try {
    await requireAdminUser();

    const payload = await parseCategoryRequest(request);
    const category = await createAdminCategory(payload.input, payload.files);

    revalidatePath("/admin");
    revalidatePath("/admin/categories");
    revalidatePath("/catalog");
    revalidatePath(`/catalog/${category.slug}`);

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
