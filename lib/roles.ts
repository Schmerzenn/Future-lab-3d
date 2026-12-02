export const USER_ROLE_LABELS: Record<string, string> = {
  ADMIN: "Администратор",
  CUSTOMER: "Покупатель",
  MANAGER: "Менеджер"
};

export const USER_ROLE_OPTIONS = [
  { label: USER_ROLE_LABELS.CUSTOMER, value: "CUSTOMER" },
  { label: USER_ROLE_LABELS.MANAGER, value: "MANAGER" },
  { label: USER_ROLE_LABELS.ADMIN, value: "ADMIN" }
] as const;

export function getUserRoleLabel(role: string) {
  return USER_ROLE_LABELS[role] ?? role;
}

export function canAccessAdmin(role: string | null | undefined) {
  return role === "ADMIN" || role === "MANAGER";
}

export function canManageProducts(role: string | null | undefined) {
  return role === "ADMIN" || role === "MANAGER";
}

export function canManageUsers(role: string | null | undefined) {
  return role === "ADMIN";
}
