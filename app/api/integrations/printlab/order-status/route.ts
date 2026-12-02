import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  applyPrintLabStatusWebhook,
  isPrintLabStatusWebhookAuthorized,
  parsePrintLabOrderStatusWebhookPayload
} from "@/features/integrations/printlab-status";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function revalidateOrderPaths(orderId: string, orderNumber: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/order-success/${orderNumber}`);
}

function revalidateCustomRequestPaths(customRequestId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/custom-orders");
  revalidatePath(`/admin/custom-orders/${customRequestId}`);
}

export async function POST(request: Request) {
  try {
    if (
      !isPrintLabStatusWebhookAuthorized(request.headers.get("Authorization"))
    ) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Unauthorized"
          }
        },
        {
          status: 401
        }
      );
    }

    const payload = await readJsonRequest(request);
    const input = parsePrintLabOrderStatusWebhookPayload(payload);
    const result = await applyPrintLabStatusWebhook(input);

    if (result.entityType === "custom_request") {
      revalidateCustomRequestPaths(result.customRequest.id);

      return NextResponse.json({
        customRequest: result.customRequest
      });
    }

    revalidateOrderPaths(result.order.id, result.order.orderNumber);

    return NextResponse.json({ order: result.order });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
