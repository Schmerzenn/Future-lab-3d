"use client";

import type { UserRole } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Select } from "@/components/ui";
import { USER_ROLE_OPTIONS, getUserRoleLabel } from "@/lib/roles";

type AdminUserRoleFormProps = {
  disabled?: boolean;
  initialRole: UserRole;
  userId: string;
};

type AdminUserRoleResponse =
  | {
      user: {
        id: string;
        role: UserRole;
      };
    }
  | {
      error: {
        message: string;
      };
    };

export function AdminUserRoleForm({
  disabled = false,
  initialRole,
  userId
}: AdminUserRoleFormProps) {
  const router = useRouter();
  const [currentRole, setCurrentRole] = useState<UserRole>(initialRole);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateRole() {
    setIsSubmitting(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        body: JSON.stringify({
          role: selectedRole
        }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "PATCH"
      });
      const payload = (await response.json()) as AdminUserRoleResponse;

      if (!response.ok || !("user" in payload)) {
        setError(
          "error" in payload
            ? payload.error.message
            : "Не удалось обновить роль пользователя"
        );
        return;
      }

      setCurrentRole(payload.user.role);
      setSelectedRole(payload.user.role);
      setMessage(`Роль изменена: ${getUserRoleLabel(payload.user.role)}.`);
      router.refresh();
    } catch {
      setError("Не удалось обновить роль пользователя. Попробуйте еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full space-y-2">
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <Select
          disabled={disabled || isSubmitting}
          label="Роль"
          name={`role-${userId}`}
          onChange={(event) => setSelectedRole(event.target.value as UserRole)}
          value={selectedRole}
        >
          {USER_ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Button
          className="px-4"
          disabled={disabled || isSubmitting || selectedRole === currentRole}
          onClick={updateRole}
          size="sm"
          type="button"
        >
          {isSubmitting ? "Сохранение..." : "Сохранить"}
        </Button>
      </div>
      {message ? (
        <p className="text-xs font-semibold text-emerald-700">{message}</p>
      ) : null}
      {error ? <p className="text-xs font-semibold text-red-700">{error}</p> : null}
    </div>
  );
}
