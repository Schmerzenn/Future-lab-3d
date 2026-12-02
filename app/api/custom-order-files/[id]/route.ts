import { downloadCustomOrderModel } from "@/features/custom-order/custom-order.download";
import { verifySignedModelDownload } from "@/features/uploads/private-model.storage";
import { ForbiddenError, toApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const query = new URL(request.url).searchParams;
    if (!verifySignedModelDownload(id, query.get("expires"), query.get("signature"))) {
      throw new ForbiddenError("Invalid or expired model download link");
    }
    return await downloadCustomOrderModel(id);
  } catch (error) {
    const apiError = toApiError(error);
    return Response.json(apiError.body, { status: apiError.status });
  }
}
