import { requireAdminUser } from "@/features/admin/admin.auth";
import { downloadCustomOrderModel } from "@/features/custom-order/custom-order.download";
import { toApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminUser();
    const { id } = await context.params;
    return await downloadCustomOrderModel(id);
  } catch (error) {
    const apiError = toApiError(error);
    return Response.json(apiError.body, { status: apiError.status });
  }
}
