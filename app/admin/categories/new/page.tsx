import type { Metadata } from "next";
import Link from "next/link";
import { AdminCategoryForm } from "@/features/admin/categories/components/AdminCategoryForm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Новая категория"
};

export default function NewAdminCategoryPage() {
  return (
    <div className="space-y-5">
      <Link
        className="text-sm font-bold text-accentDark underline-offset-4 hover:underline"
        href="/admin/categories"
      >
        Назад к категориям
      </Link>
      <AdminCategoryForm mode="create" />
    </div>
  );
}
