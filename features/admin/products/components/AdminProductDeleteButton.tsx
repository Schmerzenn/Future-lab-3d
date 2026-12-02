"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";

type AdminProductDeleteButtonProps = {
  className?: string;
  orderItemCount: number;
  productId: string;
  productTitle: string;
};

type DeleteProductResponse =
  | {
      product: {
        id: string;
      };
    }
  | {
      error: {
        message: string;
      };
    };

export function AdminProductDeleteButton({
  className,
  orderItemCount,
  productId,
  productTitle
}: AdminProductDeleteButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (orderItemCount > 0) {
    return (
      <p className="max-w-sm text-sm leading-6 text-muted">
        Удаление заблокировано: товар уже есть в заказах ({orderItemCount}).
        Чтобы скрыть товар, снимите флаг публикации.
      </p>
    );
  }

  async function handleDelete() {
    setError(null);

    const confirmed = window.confirm(
      `Удалить товар "${productTitle}"? Это действие нельзя отменить.`
    );

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: "DELETE"
      });
      const payload = (await response.json()) as DeleteProductResponse;

      if (!response.ok || !("product" in payload)) {
        setError(
          "error" in payload
            ? payload.error.message
            : "Не удалось удалить товар"
        );
        return;
      }

      router.push("/admin/products?status=deleted");
      router.refresh();
    } catch {
      setError("Не удалось удалить товар. Попробуйте еще раз.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        className={
          className ??
          "inline-flex h-9 items-center justify-center rounded-full border border-foreground bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted"
        }
        disabled={isDeleting}
        onClick={handleDelete}
        size="sm"
        variant="ghost"
      >
        {isDeleting ? "Удаляем..." : "Удалить"}
      </Button>
      {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}
