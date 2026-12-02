import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getProducts } from "@/features/catalog/catalog.service";
import { parseCatalogProductQuery } from "@/features/catalog/catalog.validation";
import { toApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const query = parseCatalogProductQuery(request.nextUrl.searchParams);
    const products = await getProducts(query);

    return NextResponse.json(products);
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
