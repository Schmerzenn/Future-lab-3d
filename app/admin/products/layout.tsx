import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canManageProducts } from "@/lib/roles";

type AdminProductsLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default async function AdminProductsLayout({
  children
}: AdminProductsLayoutProps) {
  const user = await getCurrentUser();

  if (!user || !canManageProducts(user.role)) {
    redirect("/admin");
  }

  return children;
}
