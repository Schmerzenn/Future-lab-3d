import type { ReactNode } from "react";
import { Card } from "./Card";

type EmptyStateProps = {
  action?: ReactNode;
  description: string;
  icon?: ReactNode;
  title: string;
};

export function EmptyState({ action, description, icon, title }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center text-center" variant="muted">
      {icon ? (
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white text-accentDark shadow-inner-soft">
          {icon}
        </div>
      ) : null}
      <h2 className="font-display text-2xl font-bold text-foreground">{title}</h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}
