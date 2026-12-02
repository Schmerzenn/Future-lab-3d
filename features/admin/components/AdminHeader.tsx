import Link from "next/link";
import { Badge } from "@/components/ui";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { getUserRoleLabel } from "@/lib/roles";

type AdminHeaderProps = {
  role: string;
};

export function AdminHeader({ role }: AdminHeaderProps) {
  const actionButtonClass =
    "inline-flex h-11 min-w-24 items-center justify-center rounded-full border border-foreground bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <header className="rounded-[2rem] border border-line bg-surface p-5 shadow-soft">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Badge variant="success">{getUserRoleLabel(role)}</Badge>
          <h1 className="mt-3 font-display text-3xl font-black text-foreground sm:text-4xl">
            Панель управления
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-2xl border border-line bg-surfaceMuted px-4 py-2 text-sm">
            <span className="block text-xs font-bold uppercase tracking-[0.14em] text-muted">
              Аккаунт
            </span>
            <span className="font-bold text-foreground">Admin</span>
          </div>
          <Link className={actionButtonClass} href="/">
            На сайт
          </Link>
          <LogoutButton className={actionButtonClass} />
        </div>
      </div>
    </header>
  );
}
