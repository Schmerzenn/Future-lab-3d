import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireProductAdmin } from "@/features/admin/admin.auth";
import {
  deleteAdminProduct,
  updateAdminProduct
} from "@/features/admin/products/product.service";
import { parseAdminProductFormData } from "@/features/admin/products/product.validation";
import { toApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminProductRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function revalidateProductPaths(categorySlug: string, productSlug: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${categorySlug}`);
  revalidatePath(`/product/${productSlug}`);
}

export async function PATCH(request: Request, context: AdminProductRouteContext) {
  try {
    await requireProductAdmin();

    const { id } = await context.params;
    const payload = parseAdminProductFormData(await request.formData());
    const product = await updateAdminProduct(id, payload.input, payload.files);

    revalidateProductPaths(product.category.slug, product.slug);

    return NextResponse.json({ product });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}

export async function DELETE(
  _request: Request,
  context: AdminProductRouteContext
) {
  try {
    await requireProductAdmin();

    const { id } = await context.params;
    const product = await deleteAdminProduct(id);

    revalidateProductPaths(product.category.slug, product.slug);

    return NextResponse.json({ product });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
