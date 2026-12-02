import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type BadgeVariant = "accent" | "neutral" | "success" | "warning";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  children: ReactNode;
  variant?: BadgeVariant;
};

const variants: Record<BadgeVariant, string> = {
  accent: "border-line bg-foreground text-white",
  neutral: "border-line bg-surfaceMuted text-muted",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700"
};

export function Badge({
  children,
  className,
  variant = "accent",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.16em]",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
