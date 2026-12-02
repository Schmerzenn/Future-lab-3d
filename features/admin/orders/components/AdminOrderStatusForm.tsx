"use client";

import type { OrderStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Select } from "@/components/ui";
import {
  ADMIN_ORDER_STATUS_LABELS,
  ADMIN_ORDER_STATUS_OPTIONS
} from "../order.constants";

type AdminOrderStatusFormProps = {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
};

type AdminOrderStatusResponse =
  | {
      order: {
        id: string;
        orderNumber: string;
        status: OrderStatus;
      };
    }
  | {
      error: {
        message: string;
      };
    };

export function AdminOrderStatusForm({
  orderId,
  orderNumber,
  status
}: AdminOrderStatusFormProps) {
  const router = useRouter();
  const [currentStatus, setCurrentStatus] = useState<OrderStatus>(status);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(status);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function updateStatus(nextStatus: OrderStatus) {
    setIsSubmitting(true);
    setSubmitError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        body: JSON.stringify({
          status: nextStatus
        }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "PATCH"
      });
      const payload = (await response.json()) as AdminOrderStatusResponse;

      if (!response.ok || !("order" in payload)) {
        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось обновить статус заказа"
        );
        return;
      }

      setCurrentStatus(payload.order.status);
      setSelectedStatus(payload.order.status);
      setSuccessMessage(
        `Статус заказа ${payload.order.orderNumber} обновлен.`
      );
      router.refresh();
    } catch {
      setSubmitError(
        "Не удалось обновить статус заказа. Попробуйте еще раз."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancel() {
    const confirmed = window.confirm(
      `Отменить заказ ${orderNumber}? Это безопасно сохранит заказ в истории.`
    );

    if (!confirmed) {
      return;
    }

    await updateStatus("CANCELLED");
  }

  return (
    <Card>
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-black text-foreground">
            Управление статусом
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Обновите текущий этап обработки заказа. Синхронизация с ПринтЛаб
            выполняется автоматически после создания заказа.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Select
            label="Статус заказа"
            name="status"
            onChange={(event) =>
              setSelectedStatus(event.target.value as OrderStatus)
            }
            value={selectedStatus}
          >
            {ADMIN_ORDER_STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {ADMIN_ORDER_STATUS_LABELS[option]}
              </option>
            ))}
          </Select>
          <Button
            disabled={isSubmitting || selectedStatus === currentStatus}
            onClick={() => updateStatus(selectedStatus)}
            type="button"
          >
            {isSubmitting ? "Сохранение..." : "Сохранить"}
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            disabled={isSubmitting || currentStatus === "CANCELLED"}
            onClick={handleCancel}
            type="button"
            variant="secondary"
          >
            Отменить заказ
          </Button>
          <p className="text-sm leading-6 text-muted">
            Отмена не удаляет заказ и позиции, поэтому история покупки остается
            доступной в админке.
          </p>
        </div>

        {successMessage ? (
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
            {successMessage}
          </p>
        ) : null}
        {submitError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
