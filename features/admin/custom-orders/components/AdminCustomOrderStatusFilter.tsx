import type { CustomRequestStatus } from "@prisma/client";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import {
  ADMIN_CUSTOM_REQUEST_STATUS_LABELS,
  ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS
} from "../custom-order.constants";

type AdminCustomOrderStatusFilterProps = {
  currentStatus?: CustomRequestStatus;
};

const hiddenFilterStatuses = new Set<CustomRequestStatus>([
  "APPROVED",
  "IN_PRODUCTION",
  "READY",
  "CLARIFICATION",
  "QUOTED",
  "REVIEWING"
]);

function getFilterHref(status?: CustomRequestStatus) {
  return status
    ? `/admin/custom-orders?status=${status}`
    : "/admin/custom-orders";
}

export function AdminCustomOrderStatusFilter({
  currentStatus
}: AdminCustomOrderStatusFilterProps) {
  const filters: Array<{
    href: string;
    isActive: boolean;
    label: string;
  }> = [
    {
      href: getFilterHref(),
      isActive: !currentStatus,
      label: "Все"
    },
    ...ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS.filter(
      (status) => !hiddenFilterStatuses.has(status)
    ).map((status) => ({
      href: getFilterHref(status),
      isActive: currentStatus === status,
      label: ADMIN_CUSTOM_REQUEST_STATUS_LABELS[status]
    }))
  ];

  return (
    <nav aria-label="Фильтр заявок по статусу" className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <Link
          aria-current={filter.isActive ? "page" : undefined}
          className={cn(
            "inline-flex h-9 items-center rounded-full border px-4 text-sm font-semibold transition",
            filter.isActive
              ? "border-accent bg-accent text-white shadow-soft"
              : "border-line bg-surface text-foreground hover:-translate-y-0.5 hover:border-accent hover:text-accentDark"
          )}
          href={filter.href}
          key={filter.href}
        >
          {filter.label}
        </Link>
      ))}
    </nav>
  );
}
