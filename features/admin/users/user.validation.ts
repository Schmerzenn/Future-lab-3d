import type { UserRole } from "@prisma/client";
import { USER_ROLE_OPTIONS } from "@/lib/roles";
import { assertAllowedString, readRecord } from "@/lib/validation";

export type UpdateAdminUserRoleInput = {
  role: UserRole;
};

const USER_ROLE_VALUES = new Set<string>(
  USER_ROLE_OPTIONS.map((option) => option.value)
);

export function parseUpdateAdminUserRolePayload(
  payload: unknown
): UpdateAdminUserRoleInput {
  const { role } = readRecord(payload);

  return {
    role: assertAllowedString(
      typeof role === "string" ? role : "",
      USER_ROLE_VALUES,
      "role",
      "User role is unsupported"
    ) as UserRole
  };
}
