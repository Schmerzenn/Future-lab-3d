import { handlePrintMarginRetryRequest } from "@/features/integrations/printmargin.retry-route";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handlePrintMarginRetryRequest(request);
}
