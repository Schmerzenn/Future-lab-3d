import type { TextareaHTMLAttributes } from "react";
import { cn } from "./cn";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  error?: string;
  helperText?: string;
  label?: string;
};

export function Textarea({
  className,
  error,
  helperText,
  id,
  label,
  name,
  ...props
}: TextareaProps) {
  const textareaId = id ?? name;

  return (
    <label className="block space-y-2" htmlFor={textareaId}>
      {label ? (
        <span className="text-sm font-semibold text-foreground">{label}</span>
      ) : null}
      <textarea
        className={cn(
          "min-h-32 w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accentSoft disabled:cursor-not-allowed disabled:bg-surfaceMuted",
          error && "border-red-500 focus:border-red-500 focus:ring-red-100",
          className
        )}
        id={textareaId}
        name={name}
        {...props}
      />
      {error ? (
        <span className="text-sm font-medium text-red-600">{error}</span>
      ) : helperText ? (
        <span className="text-sm text-muted">{helperText}</span>
      ) : null}
    </label>
  );
}
