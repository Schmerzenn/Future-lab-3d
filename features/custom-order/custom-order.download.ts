import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors";
import { readPrivateModelFile } from "@/features/uploads/private-model.storage";

export async function downloadCustomOrderModel(requestId: string) {
  const request = await prisma.customModelRequest.findUnique({
    select: { fileName: true, fileStorageKey: true },
    where: { id: requestId }
  });
  if (!request?.fileStorageKey) throw new NotFoundError("Model file not found");
  const bytes = await readPrivateModelFile(request.fileStorageKey);
  const fileName = request.fileName || "model";
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="model"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Content-Length": String(bytes.length),
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
