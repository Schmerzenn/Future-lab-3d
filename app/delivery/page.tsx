import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { CustomOrderCtaSection } from "@/components/sections";
import { Container } from "@/components/ui";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  description: "Сроки производства, способы получения и условия оплаты заказов на 3D-печать.",
  path: "/delivery",
  title: "Доставка и оплата"
});

const deliveryMethods = [
  ["Самовывоз", "Заберите готовое изделие самостоятельно после подтверждения готовности."],
  ["Курьер", "Адрес и стоимость доставки уточняются при оформлении заказа."],
  ["Транспортная служба", "Отправим в другой город, если изделие можно безопасно упаковать."]
];

export default function DeliveryPage() {
  return <main>
    <section aria-labelledby="delivery-title" className="relative isolate w-full overflow-hidden bg-[#EDEAE5] text-foreground">
      <Image alt="" className="object-cover object-[45%_center] sm:object-center" fill priority sizes="100vw" src="/images/banner/delivery-light.png" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#F4F2EF]/95 via-[#F4F2EF]/80 to-[#F4F2EF]/30 sm:from-[#F4F2EF]/90 sm:via-[#F4F2EF]/55 sm:to-transparent" />
      <Container className="relative z-10 flex min-h-[320px] flex-col justify-center py-12 sm:min-h-[360px] lg:min-h-[390px]">
        <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.18em] text-accentDark">Доставка и оплата</p>
          <h1 id="delivery-title" className="mt-4 font-display text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">От печати до ваших рук.</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#383C42]">Согласуем параметры и сроки, проверим готовое изделие и передадим его удобным способом.</p>
        </div>
      </Container>
    </section>
    <Container size="xl" className="space-y-12 py-8 sm:space-y-16 sm:py-10">
      <Breadcrumbs items={[{ href: "/", label: "Главная" }, { label: "Доставка и оплата" }]} />
      <section id="sroki-pechati">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><h2 className="font-display text-3xl font-black sm:text-4xl">Сроки</h2></div><p className="max-w-xl text-sm leading-6 text-muted">Время печати зависит от размера, материала, количества и постобработки. Точный срок согласуем после проверки модели.</p></div>
        <dl className="mt-7 grid border-y border-line sm:grid-cols-3">{[
          ["1–2 дня", "Готовые изделия при наличии модели"],
          ["2–5 дней", "Индивидуальная печать после согласования"],
          ["По запросу", "Крупные детали и партии изделий"]
        ].map(([term, description]) => <div className="border-b border-line py-5 last:border-b-0 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0" key={term}><dt className="font-display text-2xl font-black">{term}</dt><dd className="mt-2 text-sm leading-6 text-muted">{description}</dd></div>)}</dl>
      </section>
      <section id="sposoby-polucheniya"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="font-display text-3xl font-black sm:text-4xl">Способы получения</h2></div><Link className="text-sm font-bold text-accentDark underline" href="/custom-order">Отправить модель ↗</Link></div><div className="mt-7 grid gap-3 md:grid-cols-3">{deliveryMethods.map(([title, description]) => <article className="border-t-2 border-foreground bg-surface px-5 py-6" key={title}><h3 className="font-display text-xl font-black">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{description}</p></article>)}</div></section>
      <section id="proverka-upakovka"><h2 className="font-display text-3xl font-black sm:text-4xl">Важные условия</h2><div className="mt-7 divide-y divide-line border-y border-line"><div className="grid gap-2 py-5 md:grid-cols-[240px_1fr]"><h3 className="font-display text-xl font-bold">Проверка и упаковка</h3><p className="max-w-2xl text-sm leading-6 text-muted">Осматриваем изделие, удаляем поддержки и подбираем упаковку для безопасной доставки.</p></div><div className="grid gap-2 py-5 md:grid-cols-[240px_1fr]"><h3 className="font-display text-xl font-bold">Оплата после согласования</h3><p className="max-w-2xl text-sm leading-6 text-muted">Окончательную стоимость печати, способ оплаты и стоимость доставки сообщим после проверки заказа. Предварительный расчёт на сайте не является счётом.</p></div></div></section>
    </Container>
    <CustomOrderCtaSection />
  </main>;
}
