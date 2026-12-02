import type { CrmSyncStatus, OrderStatus, PaymentStatus } from "@prisma/client";
import { Badge } from "@/components/ui";
import {
  ADMIN_CRM_SYNC_STATUS_LABELS,
  ADMIN_ORDER_STATUS_LABELS,
  ADMIN_PAYMENT_STATUS_LABELS
} from "../order.constants";

type BadgeVariant = "accent" | "neutral" | "success" | "warning";

const orderStatusVariants: Record<OrderStatus, BadgeVariant> = {
  CANCELLED: "neutral",
  COMPLETED: "success",
  CONFIRMED: "accent",
  IN_PRODUCTION: "accent",
  NEW: "warning",
  READY: "success",
  SHIPPED: "success"
};

const crmStatusVariants: Record<CrmSyncStatus, BadgeVariant> = {
  FAILED: "warning",
  NOT_CONFIGURED: "neutral",
  PENDING: "accent",
  SYNCED: "success"
};

const paymentStatusVariants: Record<PaymentStatus, BadgeVariant> = {
  FAILED: "warning",
  NOT_REQUIRED: "neutral",
  PAID: "success",
  PENDING: "warning",
  REFUNDED: "neutral"
};

type AdminOrderStatusBadgeProps = {
  status: OrderStatus;
};

type AdminCrmSyncBadgeProps = {
  status: CrmSyncStatus;
};

type AdminPaymentStatusBadgeProps = {
  status: PaymentStatus;
};

export function AdminOrderStatusBadge({ status }: AdminOrderStatusBadgeProps) {
  return (
    <Badge variant={orderStatusVariants[status]}>
      {ADMIN_ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AdminCrmSyncBadge({ status }: AdminCrmSyncBadgeProps) {
  return (
    <Badge variant={crmStatusVariants[status]}>
      {ADMIN_CRM_SYNC_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AdminPaymentStatusBadge({ status }: AdminPaymentStatusBadgeProps) {
  return (
    <Badge variant={paymentStatusVariants[status]}>
      {ADMIN_PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

