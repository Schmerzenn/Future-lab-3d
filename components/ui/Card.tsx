import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type CardVariant = "default" | "muted" | "outline";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  interactive?: boolean;
  variant?: CardVariant;
};

const variants: Record<CardVariant, string> = {
  default: "border-line bg-surface",
  muted: "border-line bg-surfaceMuted",
  outline: "border-line bg-surface"
};

export function Card({
  children,
  className,
  interactive = false,
  variant = "default",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-6",
        variants[variant],
        interactive && "transition duration-200 hover:-translate-y-1 hover:shadow-lift",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
