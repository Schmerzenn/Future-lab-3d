import { cn } from "./cn";

export const selectFieldClass =
  "h-11 w-full rounded-xl border border-line bg-surface px-4 pr-10 text-left text-sm font-medium text-foreground outline-none transition placeholder:text-muted hover:border-muted focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accentSoft disabled:cursor-not-allowed disabled:border-line disabled:bg-surfaceMuted disabled:text-muted";

export const selectMenuClass =
  "absolute left-0 right-0 top-full z-[110] overflow-hidden rounded-b-xl border border-t-0 border-line bg-surface shadow-lift";

export const selectOptionClass =
  "flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm font-medium text-foreground transition hover:bg-accentSoft hover:text-accentDark focus-visible:bg-accentSoft focus-visible:text-accentDark focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-surface";

export function selectFieldState(isOpen: boolean, hasError: boolean) {
  return cn(
    isOpen && "rounded-b-none border-accent ring-[3px] ring-accentSoft",
    hasError && "border-red-500 hover:border-red-500 focus-visible:border-red-500 focus-visible:ring-red-100"
  );
}

export function SelectChevron({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">
      <svg className={cn("h-4 w-4 transition-transform", open && "rotate-180")} fill="none" viewBox="0 0 20 20">
        <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </span>
  );
}
