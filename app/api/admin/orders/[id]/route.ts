import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/features/admin/admin.auth";
import { updateAdminOrderStatus } from "@/features/admin/orders/order.service";
import { parseUpdateAdminOrderStatusPayload } from "@/features/admin/orders/order.validation";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminOrderRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function revalidateOrderPaths(orderId: string, orderNumber: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/order-success/${orderNumber}`);
}

export async function PATCH(request: Request, context: AdminOrderRouteContext) {
  try {
    await requireAdminUser();

    const { id } = await context.params;
    const payload = await readJsonRequest(request);
    const input = parseUpdateAdminOrderStatusPayload(payload);
    const order = await updateAdminOrderStatus(id, input.status);

    revalidateOrderPaths(order.id, order.orderNumber);

    return NextResponse.json({ order });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
