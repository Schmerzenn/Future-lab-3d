import type { CustomRequestStatus } from "@prisma/client";
import { assertAllowedString, readRecord } from "@/lib/validation";
import { ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS } from "./custom-order.constants";

export type UpdateAdminCustomOrderStatusInput = {
  status: CustomRequestStatus;
};

const CUSTOM_REQUEST_STATUS_VALUES = new Set<string>(
  ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS
);

export function parseAdminCustomOrderStatusFilter(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  return CUSTOM_REQUEST_STATUS_VALUES.has(value)
    ? (value as CustomRequestStatus)
    : undefined;
}

export function parseUpdateAdminCustomOrderStatusPayload(
  payload: unknown
): UpdateAdminCustomOrderStatusInput {
  const { status } = readRecord(payload);

  return {
    status: assertAllowedString(
      typeof status === "string" ? status : "",
      CUSTOM_REQUEST_STATUS_VALUES,
      "status",
      "Custom request status is unsupported"
    ) as CustomRequestStatus
  };
}
