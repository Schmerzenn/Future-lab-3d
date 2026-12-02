"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import type { CatalogFilterOptionsDto, CatalogProductQuery, CategoryDto } from "@/features/catalog/catalog.types";
import { useCatalogNavigation } from "./CatalogNavigation";

type Props = { categories: CategoryDto[]; filterOptions: CatalogFilterOptionsDto; filters: CatalogProductQuery; queryString: string };
const filterKeys = ["category", "material", "color", "inStock", "minPrice", "maxPrice"] as const;
const groupKeys = ["category", "material", "color"] as const;

export function validatePriceRange(minText: string, maxText: string): string | null {
  const min = minText.trim() === "" ? null : Number(minText);
  const max = maxText.trim() === "" ? null : Number(maxText);
  if ((min !== null && (!Number.isFinite(min) || min < 0)) || (max !== null && (!Number.isFinite(max) || max < 0))) return "Цена должна быть неотрицательным числом.";
  if (min !== null && max !== null && min > max) return "Цена «от» не может быть больше цены «до».";
  return null;
}

function CheckGroup({ label, name, options, selected }: { label: string; name: string; options: { label: string; value: string }[]; selected: string[] }) {
  const [expanded, setExpanded] = useState(false);
  return <fieldset className="border-t border-line pt-4">
    <legend className="text-sm font-bold text-foreground">{label}</legend>
    <div className="mt-3 space-y-1">
      {options.length ? options.map((option, index) => <label className={`${!expanded && index >= 5 ? "hidden " : "flex "}min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-foreground transition hover:bg-surfaceMuted`} key={option.value}>
        <input className="h-4 w-4 accent-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" defaultChecked={selected.includes(option.value)} name={name} type="checkbox" value={option.value} />
        <span>{option.label}</span>
      </label>) : <p className="text-sm text-muted">Нет доступных значений</p>}
    </div>
    {options.length > 5 && <button className="mt-2 text-sm font-semibold text-accentDark hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" onClick={() => setExpanded((value) => !value)} type="button">{expanded ? "Свернуть" : `Показать ещё (${options.length - 5})`}</button>}
  </fieldset>;
}

export function CatalogFilters({ categories, filterOptions, filters, queryString }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const { navigate, pending } = useCatalogNavigation();
  function normalizePriceInputs() {
    const form = formRef.current;
    if (!form) return { minText: "", maxText: "", valid: false };
    const minInput = form.elements.namedItem("minPrice") as HTMLInputElement;
    const maxInput = form.elements.namedItem("maxPrice") as HTMLInputElement;
    const lower = filterOptions.minPrice;
    const upper = filterOptions.maxPrice;
    if (lower === null || upper === null) {
      minInput.value = ""; maxInput.value = "";
      return { minText: "", maxText: "", valid: true };
    }
    const parse = (value: string, fallback: number) => /^\d+(?:[.,]\d{1,2})?$/.test(value.trim()) ? Number(value.trim().replace(",", ".")) : fallback;
    const min = Math.min(upper, Math.max(lower, parse(minInput.value, lower)));
    const max = Math.min(upper, Math.max(lower, parse(maxInput.value, upper)));
    if (min > max) {
      setPriceError("Цена «от» не может быть больше цены «до».");
      return { minText: String(min), maxText: String(max), valid: false };
    }
    minInput.value = String(min); maxInput.value = String(max);
    setPriceError(null);
    return { minText: minInput.value, maxText: maxInput.value, valid: true };
  }

  function applyFilters() {
    if (!formRef.current) return;
    const data = new FormData(formRef.current);
    const { minText, maxText, valid } = normalizePriceInputs();
    const error = validatePriceRange(minText, maxText);
    if (!valid) return;
    setPriceError(error);
    if (error) return;
    const params = new URLSearchParams(queryString);
    params.delete("page");
    for (const key of groupKeys) {
      params.delete(key);
      data.getAll(key).forEach((value) => params.append(key, String(value)));
    }
    const stock = String(data.get("inStock") ?? "");
    if (stock) params.set("inStock", stock);
    else params.delete("inStock");
    // Published catalog bounds are display defaults, not active filters.
    for (const [key, value, bound] of [["minPrice", minText, filterOptions.minPrice], ["maxPrice", maxText, filterOptions.maxPrice]] as const) {
      if (value && (params.has(key) || bound === null || Number(value) !== bound)) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    navigate(query ? `/catalog?${query}` : "/catalog");
    setMobileOpen(false);
  }

  function resetFilters() {
    formRef.current?.reset();
    const minInput = formRef.current?.elements.namedItem("minPrice") as HTMLInputElement | null;
    const maxInput = formRef.current?.elements.namedItem("maxPrice") as HTMLInputElement | null;
    if (minInput) minInput.value = String(filterOptions.minPrice ?? "");
    if (maxInput) maxInput.value = String(filterOptions.maxPrice ?? "");
    const params = new URLSearchParams(queryString);
    filterKeys.forEach((key) => params.delete(key));
    params.delete("page");
    setPriceError(null);
    const query = params.toString();
    navigate(query ? `/catalog?${query}` : "/catalog");
    setMobileOpen(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters();
  }

  return <aside aria-label="Фильтры каталога" className="min-w-0">
    <button aria-controls="catalog-filter-panel" aria-expanded={mobileOpen} className="flex min-h-12 w-full items-center justify-between rounded-xl border border-line bg-surface px-4 text-sm font-bold text-foreground lg:hidden" onClick={() => setMobileOpen((value) => !value)} type="button">
      Фильтры <span aria-hidden="true">{mobileOpen ? "−" : "+"}</span>
    </button>
    <div className={`${mobileOpen ? "block" : "hidden"} mt-3 rounded-2xl border border-line bg-surface p-4 shadow-soft lg:mt-0 lg:block lg:p-5`} id="catalog-filter-panel">
      <h2 className="font-display text-xl font-black text-foreground">Фильтры</h2>
      <form className="mt-4 grid gap-4" noValidate onChange={(event) => { if (event.target instanceof HTMLInputElement && (event.target.type === "checkbox" || event.target.type === "radio")) applyFilters(); }} onSubmit={handleSubmit} ref={formRef}>
        <CheckGroup label="Категории" name="category" options={categories.map((item) => ({ label: item.name, value: item.slug }))} selected={filters.categorySlugs ?? (filters.categorySlug ? [filters.categorySlug] : [])} />
        <CheckGroup label="Материалы" name="material" options={filterOptions.materials.map((value) => ({ label: value, value }))} selected={filters.materials ?? (filters.material ? [filters.material] : [])} />
        <CheckGroup label="Цвета" name="color" options={filterOptions.colors.map((value) => ({ label: value, value }))} selected={filters.colors ?? (filters.color ? [filters.color] : [])} />
        <fieldset className="border-t border-line pt-4">
          <legend className="text-sm font-bold text-foreground">Наличие</legend>
          <div className="mt-3 space-y-1">
            {([["", "Любой статус"], ["true", "В наличии"], ["false", "Под заказ"]] as const).map(([value, label]) => <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-surfaceMuted" key={value}>
              <input className="h-4 w-4 accent-accent" defaultChecked={value === (typeof filters.inStock === "boolean" ? String(filters.inStock) : "")} name="inStock" type="radio" value={value} />{label}
            </label>)}
          </div>
        </fieldset>
        <fieldset className="border-t border-line pt-4">
          <legend className="text-sm font-bold text-foreground">Цена, ₽</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-muted">От<input aria-invalid={Boolean(priceError)} className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" defaultValue={filters.minPrice ?? filterOptions.minPrice ?? ""} inputMode="decimal" name="minPrice" onBlur={normalizePriceInputs} type="text" /></label>
            <label className="text-xs font-semibold text-muted">До<input aria-invalid={Boolean(priceError)} className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" defaultValue={filters.maxPrice ?? filterOptions.maxPrice ?? ""} inputMode="decimal" name="maxPrice" onBlur={normalizePriceInputs} type="text" /></label>
          </div>
          {priceError ? <p aria-live="polite" className="mt-2 text-sm font-medium text-red-700" role="alert">{priceError}</p> : null}
        </fieldset>
        <div className="grid grid-cols-2 gap-2 pt-1 lg:grid-cols-1 xl:grid-cols-2">
          <Button disabled={pending} fullWidth type="submit">Применить</Button>
          <button className="min-h-11 rounded-full border border-line px-4 text-sm font-bold text-foreground transition hover:border-accent hover:text-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" onClick={resetFilters} type="button">Сбросить</button>
        </div>
      </form>
    </div>
  </aside>;
}
