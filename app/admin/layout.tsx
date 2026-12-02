import { redirect } from "next/navigation";
import { AdminHeader } from "@/features/admin/components/AdminHeader";
import { AdminSidebar } from "@/features/admin/components/AdminSidebar";
import { getCurrentUser } from "@/lib/auth";
import { canAccessAdmin } from "@/lib/roles";

type AdminLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const user = await getCurrentUser();

  if (!user || !canAccessAdmin(user.role)) {
    redirect("/login");
  }

  return (
    <section className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <AdminSidebar role={user.role} />
        <div className="min-w-0 space-y-5">
          <AdminHeader role={user.role} />
          <main>{children}</main>
        </div>
      </div>
    </section>
  );
}
