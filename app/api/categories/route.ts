import { NextResponse } from "next/server";
import { getCategories } from "@/features/catalog/category.service";
import { toApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await getCategories();

    return NextResponse.json({ items: categories });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
