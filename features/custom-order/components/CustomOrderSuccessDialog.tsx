"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

type Props = { orderId: string; claimToken: string | null; isAuthenticated: boolean; onClose: () => void };

export function CustomOrderSuccessDialog({ orderId, claimToken, isAuthenticated, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
    if (event.key !== "Tab") return;
    const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("button, a[href]") ?? []);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4">
    <div aria-describedby="custom-order-success-description" aria-labelledby="custom-order-success-title" aria-modal="true" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8" onKeyDown={handleKeyDown} ref={dialogRef} role="dialog">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display text-3xl font-black text-foreground" id="custom-order-success-title">Заявка отправлена!</h2>
        <button aria-label="Закрыть окно" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-xl text-foreground hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" onClick={onClose} ref={closeRef} type="button">×</button>
      </div>
      <p className="mt-4 text-base leading-7 text-muted" id="custom-order-success-description">Мы получили вашу модель и параметры печати. После проверки сообщим итоговую стоимость</p>
      <p className="mt-4 rounded-xl bg-surfaceMuted p-3 text-sm font-semibold text-foreground">Номер заявки: <span className="font-mono">{orderId.slice(0, 8)}</span></p>
      {claimToken ? <div className="mt-4 text-sm leading-6 text-muted"><p>Чтобы отслеживать заявку, войдите или зарегистрируйтесь. Сохраните код для входа с другого устройства:</p><code className="mt-2 block break-all rounded-lg bg-surfaceMuted p-2 font-mono text-xs select-all">{claimToken}</code><div className="mt-3 flex flex-wrap gap-4"><Link className="font-bold text-accentDark underline" href="/login?callbackUrl=%2Faccount%2Frequests">Войти</Link><Link className="font-bold text-accentDark underline" href="/register">Зарегистрироваться</Link></div></div> : null}
      {isAuthenticated ? <Link className="mt-5 inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-bold text-white hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" href="/account/requests">Мои заявки</Link> : null}
    </div>
  </div>, document.body);
}
