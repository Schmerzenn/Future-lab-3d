import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

type ActionLinkProps = {
  children: ReactNode;
  className?: string;
  href: string;
  variant?: "accent" | "dark" | "light" | "outline";
};

const variants = {
  accent: "bg-accent text-white hover:bg-accentDark",
  dark: "bg-foreground text-white hover:bg-accentDark",
  light: "bg-white text-foreground hover:bg-surfaceMuted",
  outline: "border border-line bg-surface text-foreground hover:border-foreground hover:bg-surfaceMuted"
} as const;

export function ActionLink({ children, className, href, variant = "accent" }: ActionLinkProps) {
  return (
    <Link
      className={cn(
        "group inline-flex min-h-12 items-center justify-center gap-3 rounded-xl px-5 py-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-6",
        variants[variant],
        className
      )}
      href={href}
    >
      <span>{children}</span>
      <svg aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 16 16">
        <path d="M2 8h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      </svg>
    </Link>
  );
}
