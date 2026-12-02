"use client";

import { useState } from "react";
import type { ProductDetailDto } from "@/features/catalog/catalog.types";

type ProductTabsProps = {
  product: ProductDetailDto;
};

type TabId = "description" | "specs" | "delivery";

const tabs: Array<{
  id: TabId;
  label: string;
}> = [
  { id: "description", label: "Описание" },
  { id: "specs", label: "Характеристики" },
  { id: "delivery", label: "Доставка" }
];

export function ProductTabs({ product }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("description");

  return (
    <section>
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab.id}
            className={
              activeTab === tab.id
                ? "rounded-full bg-foreground px-4 py-2 text-sm font-bold text-white"
                : "rounded-full px-4 py-2 text-sm font-bold text-muted transition hover:bg-accentSoft hover:text-accentDark"
            }
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {activeTab === "description" ? (
          <div className="prose prose-sm max-w-none text-muted">
            <p className="text-base leading-8">{product.description}</p>
          </div>
        ) : null}

        {activeTab === "specs" ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Материалы
              </dt>
              <dd className="mt-2 font-semibold text-foreground">
                {product.materialOptions.join(", ")}
              </dd>
            </div>
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Цвета
              </dt>
              <dd className="mt-2 font-semibold text-foreground">
                {product.colorOptions.join(", ")}
              </dd>
            </div>
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Размеры
              </dt>
              <dd className="mt-2 font-semibold text-foreground">
                {product.sizeOptions.join(", ")}
              </dd>
            </div>
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Печать
              </dt>
              <dd className="mt-2 font-semibold text-foreground">
                от {product.printTimeHours} часов
              </dd>
            </div>
          </dl>
        ) : null}

        {activeTab === "delivery" ? (
          <div className="grid gap-4 text-sm leading-6 text-muted sm:grid-cols-3">
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <h3 className="font-bold text-foreground">Согласование</h3>
              <p className="mt-2">
                После заявки уточняются материал, цвет, размер и срок печати.
              </p>
            </div>
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <h3 className="font-bold text-foreground">Изготовление</h3>
              <p className="mt-2">
                Изделие печатается и проходит визуальный контроль качества.
              </p>
            </div>
            <div className="rounded-2xl bg-surfaceMuted p-4">
              <h3 className="font-bold text-foreground">Передача</h3>
              <p className="mt-2">
                Доставка и способ оплаты выбираются при оформлении заказа.
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
