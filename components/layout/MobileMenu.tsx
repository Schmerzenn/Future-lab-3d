"use client";

import { useRef, type ReactNode } from "react";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      className="group relative xl:hidden"
      onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) {
          menuRef.current?.removeAttribute("open");
        }
      }}
      ref={menuRef}
    >
      {children}
    </details>
  );
}
