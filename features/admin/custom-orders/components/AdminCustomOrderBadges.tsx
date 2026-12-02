import type { CrmSyncStatus, CustomRequestStatus } from "@prisma/client";
import { Badge } from "@/components/ui";
import {
  ADMIN_CUSTOM_REQUEST_CRM_STATUS_LABELS,
  ADMIN_CUSTOM_REQUEST_STATUS_LABELS
} from "../custom-order.constants";

type BadgeVariant = "accent" | "neutral" | "success" | "warning";

const requestStatusVariants: Record<CustomRequestStatus, BadgeVariant> = {
  APPROVED: "success",
  CANCELLED: "neutral",
  CLARIFICATION: "warning",
  COMPLETED: "success",
  IN_PRODUCTION: "accent",
  READY: "success",
  NEW: "warning",
  QUOTED: "accent",
  REVIEWING: "accent"
};

const crmStatusVariants: Record<CrmSyncStatus, BadgeVariant> = {
  FAILED: "warning",
  NOT_CONFIGURED: "neutral",
  PENDING: "accent",
  SYNCED: "success"
};

type AdminCustomOrderStatusBadgeProps = {
  status: CustomRequestStatus;
};

type AdminCustomOrderCrmBadgeProps = {
  status: CrmSyncStatus;
};

export function AdminCustomOrderStatusBadge({
  status
}: AdminCustomOrderStatusBadgeProps) {
  return (
    <Badge variant={requestStatusVariants[status]}>
      {ADMIN_CUSTOM_REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AdminCustomOrderCrmBadge({
  status
}: AdminCustomOrderCrmBadgeProps) {
  return (
    <Badge variant={crmStatusVariants[status]}>
      {ADMIN_CUSTOM_REQUEST_CRM_STATUS_LABELS[status]}
    </Badge>
  );
}

