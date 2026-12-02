import { Badge, Card, EmptyState } from "@/components/ui";
import type { AdminUserDto } from "@/features/admin/users/user.service";
import { getUserRoleLabel } from "@/lib/roles";
import { AdminUserRoleForm } from "./AdminUserRoleForm";

type AdminUserTableProps = {
  currentUserId: string;
  users: AdminUserDto[];
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium"
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function getRoleBadgeVariant(role: string) {
  if (role === "ADMIN") {
    return "success" as const;
  }

  if (role === "MANAGER") {
    return "warning" as const;
  }

  return "neutral" as const;
}

export function AdminUserTable({ currentUserId, users }: AdminUserTableProps) {
  const visibleUsers = users.filter((user) => user.id !== currentUserId);

  if (visibleUsers.length === 0) {
    return (
      <EmptyState
        description="Зарегистрированные пользователи появятся здесь."
        title="Пользователей для управления пока нет"
      />
    );
  }

  return (
    <Card className="p-0">
      <div className="divide-y divide-line text-sm">
        <div className="hidden grid-cols-[1fr_1.25fr_auto_auto_minmax(15rem,1.4fr)] gap-4 bg-surfaceMuted px-4 py-4 text-xs font-bold uppercase tracking-[0.14em] text-muted lg:grid">
          <span>Пользователь</span>
          <span>Контакты</span>
          <span className="min-w-36">Текущая роль</span>
          <span className="min-w-36">Дата регистрации</span>
          <span>Управление ролью</span>
        </div>

        {visibleUsers.map((user) => (
          <div
            className="grid gap-4 px-4 py-5 lg:grid-cols-[1fr_1.25fr_auto_auto_minmax(15rem,1.4fr)] lg:items-start"
            key={user.id}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted lg:hidden">
                Пользователь
              </p>
              <p className="mt-1 font-bold text-foreground lg:mt-0">
                {user.name ?? "Без имени"}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted lg:hidden">
                Контакты
              </p>
              <a
                className="mt-1 block break-all font-semibold text-accentDark underline-offset-4 hover:underline lg:mt-0"
                href={`mailto:${user.email}`}
              >
                {user.email}
              </a>
              <p className="mt-2 text-sm text-muted">
                {user.phone ?? "Телефон не указан"}
              </p>
            </div>

            <div className="min-w-36">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted lg:hidden">
                Текущая роль
              </p>
              <div className="mt-1 lg:mt-0">
                <Badge variant={getRoleBadgeVariant(user.role)}>
                  {getUserRoleLabel(user.role)}
                </Badge>
              </div>
            </div>

            <div className="min-w-36 text-muted">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted lg:hidden">
                Дата регистрации
              </p>
              <p className="mt-1 lg:mt-0">{formatDate(user.createdAt)}</p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted lg:hidden">
                Управление ролью
              </p>
              <div className="mt-2 lg:mt-0">
                <AdminUserRoleForm initialRole={user.role} userId={user.id} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
