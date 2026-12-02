import { NextResponse } from "next/server";
import {
  getAccountProfile,
  updateAccountProfile
} from "@/features/account/account.service";
import { parseUpdateAccountProfileFormData } from "@/features/account/account.validation";
import { ForbiddenError, toApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function requireCurrentUserId() {
  const user = await getCurrentUser();

  if (!user) {
    throw new ForbiddenError("Нужно войти в аккаунт");
  }

  return user.id;
}

export async function GET() {
  try {
    const userId = await requireCurrentUserId();
    const profile = await getAccountProfile(userId);

    return NextResponse.json({ profile });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}

export async function PUT(request: Request) {
  try {
    assertRateLimit(request, {
      keyPrefix: "account-profile",
      limit: 20,
      windowMs: 10 * 60 * 1000
    });

    const userId = await requireCurrentUserId();
    const formData = await request.formData();
    const input = parseUpdateAccountProfileFormData(formData);
    const profile = await updateAccountProfile(userId, input);

    return NextResponse.json({ profile });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
