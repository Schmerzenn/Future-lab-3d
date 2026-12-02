import { getCurrentUser } from "@/lib/auth";
import { ForbiddenError } from "@/lib/errors";
import {
  canAccessAdmin,
  canManageProducts,
  canManageUsers
} from "@/lib/roles";

export async function requireAdminUser() {
  const user = await getCurrentUser();

  if (!user || !canAccessAdmin(user.role)) {
    throw new ForbiddenError("Admin access required");
  }

  return user;
}

export async function requireProductAdmin() {
  const user = await requireAdminUser();

  if (!canManageProducts(user.role)) {
    throw new ForbiddenError("Product management requires administrator role");
  }

  return user;
}

export async function requireUserAdmin() {
  const user = await requireAdminUser();

  if (!canManageUsers(user.role)) {
    throw new ForbiddenError("User management requires administrator role");
  }

  return user;
}
