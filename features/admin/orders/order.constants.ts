import type {
  CrmSyncStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus
} from "@prisma/client";

export const ADMIN_ORDER_STATUS_OPTIONS = [
  "NEW",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED"
] as const satisfies readonly OrderStatus[];

export const ADMIN_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CANCELLED: "Отменен",
  COMPLETED: "Завершен",
  CONFIRMED: "Подтвержден",
  IN_PRODUCTION: "В производстве",
  NEW: "Новый",
  READY: "Готов",
  SHIPPED: "Отправлен"
};

export const ADMIN_CRM_SYNC_STATUS_LABELS: Record<CrmSyncStatus, string> = {
  FAILED: "Ошибка синхронизации",
  NOT_CONFIGURED: "Интеграция не настроена",
  PENDING: "Ожидает отправки",
  SYNCED: "Синхронизирован"
};

export const ADMIN_PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  AGREEMENT_AFTER_REVIEW: "Согласование после расчета",
  BANK_TRANSFER: "Банковский перевод",
  CASH_ON_DELIVERY: "При получении"
};

export const ADMIN_PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  FAILED: "Ошибка оплаты",
  NOT_REQUIRED: "Не требуется",
  PAID: "Оплачен",
  PENDING: "Ожидает оплаты",
  REFUNDED: "Возврат"
};

export const ADMIN_DELIVERY_METHOD_LABELS: Record<string, string> = {
  COURIER: "Курьерская доставка",
  PICKUP: "Самовывоз",
  TRANSPORT_COMPANY: "Транспортная компания"
};
