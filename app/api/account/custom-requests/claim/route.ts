import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { hashGuestClaimToken } from "@/features/custom-order/custom-order.service";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { assertRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Войдите в аккаунт." }, { status: 401 });

  try {
    assertRateLimit(request, { keyPrefix: `claim-request-${user.id}`, limit: 10, windowMs: 10 * 60 * 1000 });
    const body: unknown = await request.json();
    const token = typeof body === "object" && body !== null && "token" in body
      ? (body as { token: unknown }).token : null;
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
      return NextResponse.json({ error: "Некорректный код заявки." }, { status: 400 });
    }
    const result = await prisma.customModelRequest.updateMany({
      where: { guestClaimTokenHash: hashGuestClaimToken(token), userId: null },
      data: { userId: user.id, guestClaimTokenHash: null }
    });
    if (result.count !== 1) return NextResponse.json({ error: "Заявка не найдена или уже привязана." }, { status: 404 });
    revalidatePath("/account");
    revalidatePath("/account/requests");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не удалось привязать заявку." }, { status: 400 });
  }
}
