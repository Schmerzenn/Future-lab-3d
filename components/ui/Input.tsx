import type { InputHTMLAttributes } from "react";
import { cn } from "./cn";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: string;
  helperText?: string;
  label?: string;
};

export function Input({
  className,
  error,
  helperText,
  id,
  label,
  name,
  ...props
}: InputProps) {
  const inputId = id ?? name;

  return (
    <label className="block space-y-2" htmlFor={inputId}>
      {label ? (
        <span className="text-sm font-semibold text-foreground">{label}</span>
      ) : null}
      <input
        className={cn(
          "h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accentSoft disabled:cursor-not-allowed disabled:bg-surfaceMuted",
          error && "border-red-500 focus:border-red-500 focus:ring-red-100",
          className
        )}
        id={inputId}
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
