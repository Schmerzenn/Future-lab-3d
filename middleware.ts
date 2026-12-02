import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { canAccessAdmin } from "@/lib/roles";

const adminMiddleware = withAuth({
  callbacks: {
    authorized({ token }) {
      return canAccessAdmin(token?.role);
    }
  },
  pages: {
    signIn: "/login"
  },
  secret: process.env.NEXTAUTH_SECRET
});

function isLegacyModelPath(pathname: string) {
  let decoded = pathname;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (/^\/uploads\/custom-models(?:\/|$)/i.test(decoded)) return true;

    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }

  return false;
}

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  // Legacy files may still exist on disk while their original database is being reconciled.
  // They must never be served directly from Next.js's public directory.
  if (isLegacyModelPath(request.nextUrl.pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  }

  // withAuth enriches the ordinary NextRequest before invoking its auth callback.
  return adminMiddleware(request as NextRequestWithAuth, event);
}

export const config = {
  matcher: ["/admin/:path*", "/uploads/custom-models/:path*"]
};
