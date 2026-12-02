import type { OrderStatus } from "@prisma/client";
import { assertAllowedString, readRecord } from "@/lib/validation";
import { ADMIN_ORDER_STATUS_OPTIONS } from "./order.constants";

export type UpdateAdminOrderStatusInput = {
  status: OrderStatus;
};

const ORDER_STATUS_VALUES = new Set<string>(ADMIN_ORDER_STATUS_OPTIONS);

export function parseAdminOrderStatusFilter(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  return ORDER_STATUS_VALUES.has(value) ? (value as OrderStatus) : undefined;
}

export function parseUpdateAdminOrderStatusPayload(
  payload: unknown
): UpdateAdminOrderStatusInput {
  const { status } = readRecord(payload);

  return {
    status: assertAllowedString(
      typeof status === "string" ? status : "",
      ORDER_STATUS_VALUES,
      "status",
      "Order status is unsupported"
    ) as OrderStatus
  };
}
