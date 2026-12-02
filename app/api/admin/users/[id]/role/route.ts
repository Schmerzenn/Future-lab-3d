import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireUserAdmin } from "@/features/admin/admin.auth";
import { updateAdminUserRole } from "@/features/admin/users/user.service";
import { parseUpdateAdminUserRolePayload } from "@/features/admin/users/user.validation";
import { toApiError } from "@/lib/errors";
import { readJsonRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AdminUserRoleRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  context: AdminUserRoleRouteContext
) {
  try {
    const currentAdmin = await requireUserAdmin();
    const { id } = await context.params;
    const input = parseUpdateAdminUserRolePayload(await readJsonRequest(request));
    const user = await updateAdminUserRole(id, input.role, currentAdmin.id);

    revalidatePath("/admin");
    revalidatePath("/admin/users");

    return NextResponse.json({ user });
  } catch (error) {
    const { body, status } = toApiError(error);

    return NextResponse.json(body, { status });
  }
}
