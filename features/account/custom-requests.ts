import type { CustomRequestStatus } from "@prisma/client";

export const requestStatusLabels: Record<CustomRequestStatus, string> = {
  NEW: "Новая",
  REVIEWING: "На проверке",
  CLARIFICATION: "Уточнение деталей",
  QUOTED: "Расчёт отправлен",
  APPROVED: "Подтверждена",
  IN_PRODUCTION: "В производстве",
  READY: "Готова",
  COMPLETED: "Завершена",
  CANCELLED: "Отклонена"
};

export const requestDateFormatter = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium" });
export const requestPriceFormatter = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
