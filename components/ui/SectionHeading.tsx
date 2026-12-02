import type { ReactNode } from "react";
import { cn } from "./cn";

type SectionHeadingProps = {
  description?: ReactNode;
  eyebrow: string;
  title: ReactNode;
  className?: string;
  light?: boolean;
};

export function SectionHeading({ className, description, eyebrow, light = false, title }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <p className={cn("text-xs font-bold uppercase tracking-[0.22em] text-accentDark", light && "text-accentHighlight")}>{eyebrow}</p>
      <h2 className={cn("mt-4 font-display text-3xl font-bold leading-[1.06] tracking-[-0.045em] text-foreground sm:text-4xl lg:text-[3.25rem]", light && "text-onDark")}>{title}</h2>
      {description ? <p className={cn("mt-5 max-w-2xl text-base leading-7 text-muted", light && "text-onDark/70")}>{description}</p> : null}
    </div>
  );
}
