import Image from "next/image";
import Link from "next/link";

export function BrandIdentity({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      aria-label="Лаборатория будущего — на главную"
      className="group inline-flex min-w-0 items-center gap-2 focus-visible:rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:gap-2.5"
      href="/"
    >
      <Image
        alt=""
        className="size-9 shrink-0 object-contain sm:size-11"
        height={44}
        src="/images/banner/favikon.svg"
        width={44}
      />
      <span className={`whitespace-nowrap font-display font-black leading-none tracking-[-0.045em] text-foreground transition group-hover:text-accentDark ${footer ? "text-base sm:text-xl" : "text-[12px] sm:text-base"}`}>
        Лаборатория будущего
      </span>
    </Link>
  );
}
