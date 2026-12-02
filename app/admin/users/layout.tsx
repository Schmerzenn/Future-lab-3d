import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canManageUsers } from "@/lib/roles";

type AdminUsersLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default async function AdminUsersLayout({
  children
}: AdminUsersLayoutProps) {
  const user = await getCurrentUser();

  if (!user || !canManageUsers(user.role)) {
    redirect("/admin");
  }

  return children;
}
