import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { toggleWishlistItem } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";
import { ForbiddenError, toApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type WishlistRouteContext = {
  params: Promise<{
    productId: string;
  }>;
};

async function requireAuthenticatedUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new ForbiddenError("Sign in required");
  }

  return user;
}

export async function POST(request: Request, context: WishlistRouteContext) {
  try {
    assertRateLimit(request, {
      keyPrefix: "wishlist",
      limit: 60,
      windowMs: 60 * 1000
    });

    const user = await requireAuthenticatedUser();
    const { productId } = await context.params;
    const result = await toggleWishlistItem(user.id, productId);

    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/wishlist");

    return NextResponse.json(result);
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
