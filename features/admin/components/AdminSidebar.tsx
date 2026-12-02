"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { canManageProducts, canManageUsers } from "@/lib/roles";

const adminNavigation = [
  {
    description: "Сводка магазина",
    href: "/admin",
    label: "Панель",
    marker: "П"
  },
  {
    description: "Каталог изделий",
    href: "/admin/products",
    label: "Товары",
    marker: "Т",
    requires: "products"
  },
  {
    description: "Разделы каталога",
    href: "/admin/categories",
    label: "Категории",
    marker: "К"
  },
  {
    description: "Покупки клиентов",
    href: "/admin/orders",
    label: "Заказы",
    marker: "З"
  },
  {
    description: "Заявки на 3D-печать",
    href: "/admin/custom-orders",
    label: "Заявки",
    marker: "З"
  },
  {
    description: "Роли аккаунтов",
    href: "/admin/users",
    label: "Пользователи",
    marker: "П",
    requires: "users"
  }
];

function isActivePath(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === href;
  }

  return pathname.startsWith(href);
}

type AdminSidebarProps = {
  role: string;
};

export function AdminSidebar({ role }: AdminSidebarProps) {
  const pathname = usePathname();
  const navigation = adminNavigation.filter((item) => {
    if (item.requires === "products") {
      return canManageProducts(role);
    }

    if (item.requires === "users") {
      return canManageUsers(role);
    }

    return true;
  });

  return (
    <aside className="rounded-[2rem] border border-line bg-foreground p-4 text-white shadow-lift lg:sticky lg:top-24 lg:h-fit">
      <div className="mb-5 rounded-3xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-accentSoft">
          Админ-панель
        </p>
        <p className="mt-2 font-display text-2xl font-black leading-none">
          Управление
        </p>
      </div>

      <nav aria-label="Административная навигация" className="space-y-2">
        {navigation.map((item) => {
          const isActive = isActivePath(pathname, item.href);

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-2xl border px-3 py-3 transition",
                isActive
                  ? "border-accent bg-accent text-white shadow-soft"
                  : "border-white/10 bg-white/5 text-white/80 hover:border-accentSoft hover:bg-white/10 hover:text-white"
              )}
              href={item.href}
              key={item.href}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-2xl text-sm font-black",
                  isActive
                    ? "bg-white text-accentDark"
                    : "bg-white/10 text-accentSoft group-hover:bg-accentSoft group-hover:text-accentDark"
                )}
              >
                {item.marker}
              </span>
              <span>
                <span className="block text-sm font-black">{item.label}</span>
                <span className="mt-0.5 block text-xs text-white/60">
                  {item.description}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
