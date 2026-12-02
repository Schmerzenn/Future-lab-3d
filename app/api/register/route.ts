import { NextResponse } from "next/server";
import { registerUser } from "@/features/auth/auth.service";
import { parseRegisterPayload } from "@/features/auth/auth.validation";
import { toApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertRateLimit(request, {
      keyPrefix: "register",
      limit: 5,
      windowMs: 15 * 60 * 1000
    });

    const payload = await readJsonRequest(request);
    const user = await registerUser(parseRegisterPayload(payload));

    return NextResponse.json(
      {
        user
      },
      { status: 201 }
    );
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
