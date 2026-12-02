import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/features/admin/admin.auth";
import { updateAdminCustomOrderStatus } from "@/features/admin/custom-orders/custom-order.service";
import { parseUpdateAdminCustomOrderStatusPayload } from "@/features/admin/custom-orders/custom-order.validation";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminCustomOrderRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function revalidateCustomOrderPaths(requestId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/custom-orders");
  revalidatePath(`/admin/custom-orders/${requestId}`);
}

export async function PATCH(
  request: Request,
  context: AdminCustomOrderRouteContext
) {
  try {
    await requireAdminUser();

    const { id } = await context.params;
    const payload = await readJsonRequest(request);
    const input = parseUpdateAdminCustomOrderStatusPayload(payload);
    const customOrder = await updateAdminCustomOrderStatus(id, input.status);

    revalidateCustomOrderPaths(customOrder.id);

    return NextResponse.json({ customOrder });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
