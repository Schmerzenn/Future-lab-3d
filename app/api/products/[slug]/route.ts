import { NextResponse } from "next/server";
import { getProductBySlug } from "@/features/catalog/catalog.service";
import { parseProductSlug } from "@/features/catalog/catalog.validation";
import { toApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ProductRouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

export async function GET(_request: Request, context: ProductRouteContext) {
  try {
    const { slug } = await context.params;
    const product = await getProductBySlug(parseProductSlug(slug));

    return NextResponse.json(product);
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
