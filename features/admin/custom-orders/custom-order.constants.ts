import type { CrmSyncStatus, CustomRequestStatus } from "@prisma/client";

export const ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS = [
  "NEW",
  "REVIEWING",
  "CLARIFICATION",
  "QUOTED",
  "APPROVED",
  "IN_PRODUCTION",
  "READY",
  "COMPLETED",
  "CANCELLED"
] as const satisfies readonly CustomRequestStatus[];

export const ADMIN_CUSTOM_REQUEST_STATUS_LABELS: Record<
  CustomRequestStatus,
  string
> = {
  APPROVED: "Согласована",
  CANCELLED: "Отменена",
  CLARIFICATION: "Уточнение деталей",
  COMPLETED: "Завершена",
  IN_PRODUCTION: "В производстве",
  READY: "Готова",
  NEW: "Новая",
  QUOTED: "Расчет отправлен",
  REVIEWING: "На проверке"
};

export const ADMIN_CUSTOM_REQUEST_CRM_STATUS_LABELS: Record<
  CrmSyncStatus,
  string
> = {
  FAILED: "Ошибка синхронизации",
  NOT_CONFIGURED: "Интеграция не настроена",
  PENDING: "Ожидает отправки",
  SYNCED: "Синхронизирована"
};
