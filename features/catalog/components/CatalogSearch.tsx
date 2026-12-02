"use client";

import { useState, type FormEvent } from "react";
import { createCatalogHref } from "@/features/catalog/catalog.page-query";
import { useCatalogNavigation } from "./CatalogNavigation";

type Props = { queryString: string; value?: string };

export function CatalogSearch({ queryString, value }: Props) {
  const [query, setQuery] = useState(value ?? "");
  const { navigate, pending } = useCatalogNavigation();
  const params = new URLSearchParams(queryString);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(createCatalogHref("/catalog", params, { page: undefined, search: query.trim() || undefined }));
  }

  return (
    <form className="min-w-0" onSubmit={submit} role="search">
      <label className="mb-2 block text-sm font-bold text-foreground" htmlFor="catalog-search">Поиск по названию товара</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          autoComplete="off"
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-base text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
          id="catalog-search"
          maxLength={100}
          name="search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Например, ваза или держатель"
          type="search"
          value={query}
        />
        <button className="min-h-12 rounded-full bg-accent px-6 text-sm font-bold text-white transition hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accentDark disabled:opacity-60" disabled={pending} type="submit">Найти</button>
        {value ? <button className="min-h-12 rounded-full border border-line px-5 text-sm font-bold text-foreground transition hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" onClick={() => { setQuery(""); navigate(createCatalogHref("/catalog", params, { page: undefined, search: undefined })); }} type="button">Очистить</button> : null}
      </div>
    </form>
  );
}
