"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GUEST_REQUEST_STORAGE_KEY } from "../guest-request-storage";

export function ClaimGuestRequests() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function claim(value: string) {
    const response = await fetch("/api/account/custom-requests/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: value })
    });
    return response.status;
  }

  useEffect(() => {
    let active = true;
    async function claimSaved() {
      let codes: unknown;
      try { codes = JSON.parse(localStorage.getItem(GUEST_REQUEST_STORAGE_KEY) ?? "[]"); }
      catch { return; }
      if (!Array.isArray(codes)) return;
      const remaining: string[] = [];
      let claimed = false;
      for (const code of codes) {
        if (typeof code !== "string") continue;
        try {
          const status = await claim(code);
          if (status === 200) claimed = true;
          else if (status !== 404 && status !== 400) remaining.push(code);
        } catch { remaining.push(code); }
      }
      if (!active) return;
      localStorage.setItem(GUEST_REQUEST_STORAGE_KEY, JSON.stringify(remaining));
      if (claimed) { setMessage("Гостевая заявка привязана к аккаунту."); router.refresh(); }
    }
    void claimSaved();
    return () => { active = false; };
  }, [router]);

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-end"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        try {
          const ok = (await claim(token.trim())) === 200;
          setMessage(ok ? "Заявка привязана к аккаунту." : "Код не найден или уже использован.");
          if (ok) { setToken(""); router.refresh(); }
        } catch { setMessage("Не удалось проверить код. Попробуйте позже."); }
        finally { setBusy(false); }
      }}
    >
      <div className="min-w-0 flex-1">
        <label className="block text-sm font-bold" htmlFor="claim-code">Оформляли заявку без входа?</label>
        <p className="mt-1 text-sm text-muted">Введите код из подтверждения отправки, чтобы видеть её в кабинете.</p>
        <input id="claim-code" className="mt-3 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-accent" maxLength={43} onChange={(event) => setToken(event.target.value)} placeholder="Код заявки" value={token} />
        {message ? <p aria-live="polite" className="mt-2 text-sm">{message}</p> : null}
      </div>
      <button className="h-11 rounded-full bg-foreground px-5 text-sm font-bold text-white hover:bg-accentDark disabled:opacity-50" disabled={busy || token.trim().length !== 43} type="submit">Привязать заявку</button>
    </form>
  );
}
