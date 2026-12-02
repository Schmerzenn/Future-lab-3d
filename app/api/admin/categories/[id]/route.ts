import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/features/admin/admin.auth";
import {
  deleteAdminCategory,
  updateAdminCategory
} from "@/features/admin/categories/category.service";
import {
  parseAdminCategoryFormData,
  parseAdminCategoryPayload
} from "@/features/admin/categories/category.validation";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminCategoryRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function revalidateCategoryPaths(slug: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${slug}`);
}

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

export async function PATCH(
  request: Request,
  context: AdminCategoryRouteContext
) {
  try {
    await requireAdminUser();

    const { id } = await context.params;
    const payload = await parseCategoryRequest(request);
    const category = await updateAdminCategory(id, payload.input, payload.files);

    revalidateCategoryPaths(category.slug);

    return NextResponse.json({ category });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}

export async function DELETE(
  _request: Request,
  context: AdminCategoryRouteContext
) {
  try {
    await requireAdminUser();

    const { id } = await context.params;
    const category = await deleteAdminCategory(id);

    revalidateCategoryPaths(category.slug);

    return NextResponse.json({ category });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
