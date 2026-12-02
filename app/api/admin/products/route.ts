import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireProductAdmin } from "@/features/admin/admin.auth";
import { createAdminProduct } from "@/features/admin/products/product.service";
import { parseAdminProductFormData } from "@/features/admin/products/product.validation";
import { toApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function revalidateProductPaths(categorySlug: string, productSlug: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${categorySlug}`);
  revalidatePath(`/product/${productSlug}`);
}

export async function POST(request: Request) {
  try {
    await requireProductAdmin();

    const payload = parseAdminProductFormData(await request.formData());
    const product = await createAdminProduct(payload.input, payload.files);

    revalidateProductPaths(product.category.slug, product.slug);

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
