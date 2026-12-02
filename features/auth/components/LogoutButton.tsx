"use client";

import { signOut } from "next-auth/react";
import { cn } from "@/components/ui/cn";
import { Button } from "@/components/ui";
import { clearCart } from "@/features/cart/cart.store";

type LogoutButtonProps = {
  className?: string;
  compact?: boolean;
  fullWidth?: boolean;
};

function LogoutIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M10 7V5.5A2.5 2.5 0 0 1 12.5 3h6A2.5 2.5 0 0 1 21 5.5v13A2.5 2.5 0 0 1 18.5 21h-6A2.5 2.5 0 0 1 10 18.5V17"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M3 12h11"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="m7 8 4 4-4 4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export function LogoutButton({
  className,
  compact = false,
  fullWidth = false
}: LogoutButtonProps) {
  function handleLogout() {
    clearCart();
    signOut({ callbackUrl: "/" });
  }

  return (
    <Button
      aria-label="Выйти"
      className={cn(
        compact ? "size-6 px-0" : "border border-foreground bg-surface",
        className
      )}
      fullWidth={fullWidth}
      onClick={handleLogout}
      size="md"
      variant="ghost"
      title="Выйти"
    >
      {compact ? <LogoutIcon /> : "Выйти"}
    </Button>
  );
}
