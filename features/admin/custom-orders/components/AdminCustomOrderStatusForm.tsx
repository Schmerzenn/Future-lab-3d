"use client";

import type { CustomRequestStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Select } from "@/components/ui";
import {
  ADMIN_CUSTOM_REQUEST_STATUS_LABELS,
  ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS
} from "../custom-order.constants";

type AdminCustomOrderStatusFormProps = {
  requestId: string;
  status: CustomRequestStatus;
};

type AdminCustomOrderStatusResponse =
  | {
      customOrder: {
        id: string;
        status: CustomRequestStatus;
      };
    }
  | {
      error: {
        message: string;
      };
    };

export function AdminCustomOrderStatusForm({
  requestId,
  status
}: AdminCustomOrderStatusFormProps) {
  const router = useRouter();
  const [currentStatus, setCurrentStatus] =
    useState<CustomRequestStatus>(status);
  const [selectedStatus, setSelectedStatus] =
    useState<CustomRequestStatus>(status);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function updateStatus(nextStatus: CustomRequestStatus) {
    setIsSubmitting(true);
    setSubmitError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`/api/admin/custom-orders/${requestId}`, {
        body: JSON.stringify({
          status: nextStatus
        }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "PATCH"
      });
      const payload = (await response.json()) as AdminCustomOrderStatusResponse;

      if (!response.ok || !("customOrder" in payload)) {
        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось обновить статус заявки"
        );
        return;
      }

      setCurrentStatus(payload.customOrder.status);
      setSelectedStatus(payload.customOrder.status);
      setSuccessMessage("Статус заявки обновлен.");
      router.refresh();
    } catch {
      setSubmitError(
        "Не удалось обновить статус заявки. Попробуйте еще раз."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-black text-foreground">
            Управление статусом
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Обновите текущий этап обработки заявки. Синхронизация с ПринтЛаб
            выполняется автоматически после создания заявки.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Select
            label="Статус заявки"
            name="status"
            onChange={(event) =>
              setSelectedStatus(event.target.value as CustomRequestStatus)
            }
            value={selectedStatus}
          >
            {ADMIN_CUSTOM_REQUEST_STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {ADMIN_CUSTOM_REQUEST_STATUS_LABELS[option]}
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
