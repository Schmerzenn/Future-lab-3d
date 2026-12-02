"use client";

import { useEffect, useState } from "react";
import {
  WISHLIST_COUNT_CHANGED_EVENT,
  type WishlistCountChangedDetail
} from "@/features/wishlist/wishlist.events";

type WishlistHeaderCounterProps = {
  initialCount: number;
};

export function WishlistHeaderCounter({
  initialCount
}: WishlistHeaderCounterProps) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    setCount(initialCount);
  }, [initialCount]);

  useEffect(() => {
    function handleWishlistCountChange(event: Event) {
      const detail = (event as CustomEvent<WishlistCountChangedDetail>).detail;

      if (typeof detail?.delta !== "number") {
        return;
      }

      setCount((currentCount) => Math.max(0, currentCount + detail.delta));
    }

    window.addEventListener(
      WISHLIST_COUNT_CHANGED_EVENT,
      handleWishlistCountChange
    );

    return () => {
      window.removeEventListener(
        WISHLIST_COUNT_CHANGED_EVENT,
        handleWishlistCountChange
      );
    };
  }, []);

  return (
    <span
      className="absolute -right-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 py-0.5 text-[11px] font-black leading-none text-white ring-2 ring-surface"
      suppressHydrationWarning
    >
      {count}
    </span>
  );
}
