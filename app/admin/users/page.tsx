import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui";
import { requireUserAdmin } from "@/features/admin/admin.auth";
import { AdminUserTable } from "@/features/admin/users/components/AdminUserTable";
import { getAdminUsers } from "@/features/admin/users/user.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Пользователи"
};

export default async function AdminUsersPage() {
  const currentUser = await requireUserAdmin();
  const users = await getAdminUsers();

  return (
    <div className="space-y-5">
      <Card>
        <Badge>Пользователи</Badge>
        <h2 className="mt-3 font-display text-3xl font-black text-foreground">
          Управление пользователями
        </h2>
      </Card>

      <AdminUserTable currentUserId={currentUser.id} users={users} />
    </div>
  );
}
