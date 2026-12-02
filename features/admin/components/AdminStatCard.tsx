import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { cn } from "@/components/ui/cn";

type AdminStatCardTone = "accent" | "neutral" | "success" | "warning";

type AdminStatCardProps = {
  helper: string;
  label: string;
  marker: ReactNode;
  tone?: AdminStatCardTone;
  value: number;
};

const markerTones: Record<AdminStatCardTone, string> = {
  accent: "bg-accent text-white",
  neutral: "bg-foreground text-white",
  success: "bg-emerald-600 text-white",
  warning: "bg-amber-500 text-white"
};

const numberFormatter = new Intl.NumberFormat("ru-RU");

export function AdminStatCard({
  helper,
  label,
  marker,
  tone = "accent",
  value
}: AdminStatCardProps) {
  return (
    <Card className="relative overflow-hidden" variant="default">
      <div className="absolute right-0 top-0 size-24 translate-x-8 -translate-y-8 rounded-full bg-accentSoft" />
      <div className="relative flex items-start justify-between gap-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
            {label}
          </p>
          <p className="mt-3 font-display text-4xl font-black text-foreground">
            {numberFormatter.format(value)}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">{helper}</p>
        </div>
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-2xl text-lg font-black shadow-soft",
            markerTones[tone]
          )}
        >
          {marker}
        </span>
      </div>
    </Card>
  );
}
