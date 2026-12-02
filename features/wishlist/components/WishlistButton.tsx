"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/components/ui/cn";
import {
  WISHLIST_COUNT_CHANGED_EVENT,
  type WishlistCountChangedDetail
} from "@/features/wishlist/wishlist.events";

type WishlistButtonVariant = "compact" | "wide";

type WishlistButtonProps = {
  className?: string;
  initialIsWishlisted?: boolean;
  isAuthenticated: boolean;
  productId: string;
  refreshOnToggle?: boolean;
  variant?: WishlistButtonVariant;
};

type WishlistToggleResponse =
  | {
      isWishlisted: boolean;
      productId: string;
    }
  | {
      error: {
        message: string;
      };
    };

const variantClasses: Record<WishlistButtonVariant, string> = {
  compact:
    "size-10 rounded-full border border-line bg-surface text-foreground hover:-translate-y-0.5 hover:border-accent hover:text-accentDark",
  wide:
    "size-12 rounded-full border border-line bg-surface text-foreground hover:-translate-y-0.5 hover:border-accent hover:text-accentDark"
};

function getButtonLabel(isWishlisted: boolean, isPending: boolean) {
  if (isPending) {
    return "Сохранение...";
  }

  return isWishlisted ? "Удалить из избранного" : "Добавить в избранное";
}

function HeartIcon({ filled }: { filled: boolean }) {
  return <svg aria-hidden="true" className="size-5" fill={filled ? "currentColor" : "none"} viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
}

export function WishlistButton({
  className,
  initialIsWishlisted = false,
  isAuthenticated,
  productId,
  refreshOnToggle = false,
  variant = "compact"
}: WishlistButtonProps) {
  const router = useRouter();
  const [isWishlisted, setIsWishlisted] = useState(initialIsWishlisted);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  if (!isAuthenticated) {
    return (
      <Link
        aria-label="Войти, чтобы добавить в избранное"
        className={cn(
          "inline-flex items-center justify-center transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          variantClasses[variant],
          className
        )}
        href="/login"
        title="Войти, чтобы добавить в избранное"
      >
        <HeartIcon filled={false} />
      </Link>
    );
  }

  async function handleToggle() {
    setIsPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/wishlist/${productId}`, {
        method: "POST"
      });
      const payload = (await response.json()) as WishlistToggleResponse;

      if (!response.ok || !("isWishlisted" in payload)) {
        setStatusMessage(
          "error" in payload
            ? payload.error.message
            : "Не удалось обновить избранное"
        );
        return;
      }

      const wasWishlisted = isWishlisted;
      setIsWishlisted(payload.isWishlisted);
      if (payload.isWishlisted !== wasWishlisted) {
        window.dispatchEvent(
          new CustomEvent<WishlistCountChangedDetail>(
            WISHLIST_COUNT_CHANGED_EVENT,
            {
              detail: {
                delta: payload.isWishlisted ? 1 : -1
              }
            }
          )
        );
      }
      setStatusMessage(
        payload.isWishlisted
          ? "Товар добавлен в избранное"
          : "Товар удален из избранного"
      );

      if (refreshOnToggle) {
        router.refresh();
      }
    } catch {
      setStatusMessage("Не удалось обновить избранное. Попробуйте еще раз.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className={variant === "wide" ? "space-y-2" : undefined}>
      <button
        aria-label={getButtonLabel(isWishlisted, isPending)}
        aria-pressed={isWishlisted}
        className={cn(
          "inline-flex items-center justify-center transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-60",
          isWishlisted && "border-accent bg-accentSoft text-accentDark",
          variantClasses[variant],
          className
        )}
        disabled={isPending}
        onClick={handleToggle}
        title={getButtonLabel(isWishlisted, isPending)}
        type="button"
      >
        <HeartIcon filled={isWishlisted} />
      </button>
      {statusMessage ? (
        <p className={variant === "wide" ? "text-sm font-semibold text-accentDark" : "sr-only"} role="status">
          {statusMessage}
        </p>
      ) : null}
    </div>
  );
}

