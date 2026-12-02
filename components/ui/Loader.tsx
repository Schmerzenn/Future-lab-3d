import { cn } from "./cn";

type LoaderProps = {
  className?: string;
  label?: string;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "size-5 border-2",
  md: "size-8 border-[3px]",
  lg: "size-12 border-4"
};

export function Loader({ className, label = "Загрузка", size = "md" }: LoaderProps) {
  return (
    <div className={cn("flex items-center justify-center gap-3 text-muted", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "inline-block animate-spin rounded-full border-line border-t-accent",
          sizes[size]
        )}
      />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
