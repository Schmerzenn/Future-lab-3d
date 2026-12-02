import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createCustomOrderRequest } from "@/features/custom-order/custom-order.service";
import { parseCreateCustomOrderFormData } from "@/features/custom-order/custom-order.validation";
import { toApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";
import { readBoundedFormData } from "@/features/uploads/bounded-form-data";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertRateLimit(request, {
      keyPrefix: "custom-order",
      limit: 10,
      windowMs: 10 * 60 * 1000
    });

    const payload = parseCreateCustomOrderFormData(await readBoundedFormData(request));
    const user = await getCurrentUser();
    const customOrder = await createCustomOrderRequest(
      payload.input,
      payload.files,
      undefined,
      user?.id
    );

    revalidatePath("/admin");
    revalidatePath("/admin/custom-orders");

    return NextResponse.json({ customOrder }, { status: 201 });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
