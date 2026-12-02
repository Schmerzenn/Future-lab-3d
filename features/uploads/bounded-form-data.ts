import { BadRequestError } from "@/lib/errors";

// 25 MiB model plus bounded multipart fields and headers.
export const CUSTOM_ORDER_MAX_REQUEST_BYTES = 26 * 1024 * 1024;

export async function readBoundedFormData(request: Request, maxBytes = CUSTOM_ORDER_MAX_REQUEST_BYTES) {
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maxBytes)) {
    throw new BadRequestError("Custom order request is too large");
  }
  if (!request.body) throw new BadRequestError("Custom order form is empty");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) throw new BadRequestError("Custom order request is too large");
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
  try {
    return await new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total)
    }).formData();
  } catch {
    throw new BadRequestError("Invalid custom order form data");
  }
}
