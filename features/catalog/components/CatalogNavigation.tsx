"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type MouseEvent, type ReactNode } from "react";

type CatalogNavigationContextValue = {
  navigate: (href: string) => void;
  pending: boolean;
};

const CatalogNavigationContext = createContext<CatalogNavigationContextValue | null>(null);

export function CatalogNavigation({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, setPending] = useState(false);
  const currentHref = `${pathname}${searchParams.size ? `?${searchParams.toString()}` : ""}`;

  useEffect(() => {
    setPending(false);
  }, [currentHref]);

  function navigate(href: string) {
    if (href === currentHref) return;
    setPending(true);
    router.push(href, { scroll: false });
  }

  return (
    <CatalogNavigationContext.Provider value={{ navigate, pending }}>
      {children}
    </CatalogNavigationContext.Provider>
  );
}

export function useCatalogNavigation() {
  const context = useContext(CatalogNavigationContext);
  if (!context) throw new Error("CatalogNavigation is missing");
  return context;
}

export function CatalogNavLink({ href, children, className, current }: { href: string; children: ReactNode; className: string; current?: boolean }) {
  const context = useContext(CatalogNavigationContext);
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!context || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    context.navigate(href);
  }
  return <Link aria-current={current ? "page" : undefined} className={className} href={href} onClick={handleClick} scroll={false}>{children}</Link>;
}

export function CatalogResults({ children }: { children: ReactNode }) {
  const { pending } = useCatalogNavigation();
  return (
    <div aria-busy={pending} className="relative min-w-0" id="catalog-results">
      {pending ? (
        <div aria-label="Обновление товаров" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" role="status">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="animate-pulse overflow-hidden rounded-3xl border border-line bg-surface" key={index}>
              <div className="aspect-[4/3] bg-surfaceMuted" />
              <div className="space-y-3 p-4"><div className="h-4 w-1/3 rounded bg-surfaceMuted" /><div className="h-6 w-4/5 rounded bg-surfaceMuted" /><div className="h-4 w-full rounded bg-surfaceMuted" /></div>
            </div>
          ))}
        </div>
      ) : children}
    </div>
  );
}
