import { NextResponse } from "next/server";
import { createOrder } from "@/features/orders/order.service";
import { parseCreateOrderPayload } from "@/features/orders/order.validation";
import { toApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";
import { readJsonRequest } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertRateLimit(request, {
      keyPrefix: "orders",
      limit: 20,
      windowMs: 10 * 60 * 1000
    });

    const payload = await readJsonRequest(request);
    const input = parseCreateOrderPayload(payload);
    const user = await getCurrentUser();
    const order = await createOrder(input, undefined, user?.id);

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
