"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";

type AdminCategoryDeleteButtonProps = {
  categoryId: string;
  categoryName: string;
  productCount: number;
};

type DeleteApiResponse =
  | {
      category: {
        id: string;
      };
    }
  | {
      error: {
        message: string;
      };
    };

export function AdminCategoryDeleteButton({
  categoryId,
  categoryName,
  productCount
}: AdminCategoryDeleteButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (productCount > 0) {
    return (
      <p className="max-w-sm text-sm leading-6 text-muted">
        Удаление заблокировано: в категории есть товары ({productCount}).
        Сначала перенесите или удалите товары.
      </p>
    );
  }

  async function handleDelete() {
    setError(null);

    const confirmed = window.confirm(
      `Удалить категорию "${categoryName}"? Это действие нельзя отменить.`
    );

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/categories/${categoryId}`, {
        method: "DELETE"
      });
      const payload = (await response.json()) as DeleteApiResponse;

      if (!response.ok || !("category" in payload)) {
        setError(
          "error" in payload
            ? payload.error.message
            : "Не удалось удалить категорию"
        );
        return;
      }

      router.push("/admin/categories?status=deleted");
      router.refresh();
    } catch {
      setError("Не удалось удалить категорию. Попробуйте еще раз.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        className="border border-foreground bg-surface text-foreground hover:bg-surfaceMuted"
        disabled={isDeleting}
        onClick={handleDelete}
        size="sm"
        variant="secondary"
      >
        {isDeleting ? "Удаляем..." : "Удалить"}
      </Button>
      {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}
