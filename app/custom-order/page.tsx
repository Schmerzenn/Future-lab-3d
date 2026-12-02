import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Container } from "@/components/ui";
import { CustomOrderForm } from "@/features/custom-order/components/CustomOrderForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Индивидуальная 3D-печать",
  description: "Загрузите STL, OBJ или 3MF и отправьте заявку на индивидуальную 3D-печать."
};

const facts = [
  ["Файлы", "STL, OBJ, 3MF · до 25 МБ"],
  ["Настройки", "PLA, PETG, ABS · цвет · масштаб · заполнение"],
  ["Стоимость", "Предварительная; итог после проверки модели"]
];

export default async function CustomOrderPage() {
  const user = await getCurrentUser();
  return <main className="pb-12 sm:pb-16">
    <section aria-labelledby="custom-order-title" className="relative isolate w-full overflow-hidden bg-[#EDEAE5] text-foreground">
      <Image alt="" className="object-cover object-[45%_center] sm:object-center" fill priority sizes="100vw" src="/images/banner/custom-order-light.png" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#F4F2EF]/95 via-[#F4F2EF]/80 to-[#F4F2EF]/30 sm:from-[#F4F2EF]/90 sm:via-[#F4F2EF]/55 sm:to-transparent" />
      <Container className="relative z-10 flex min-h-[340px] flex-col justify-center py-12 sm:min-h-[380px] lg:min-h-[430px]">
        <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.18em] text-accentDark">Индивидуальная 3D-печать</p>
          <h1 id="custom-order-title" className="mt-4 font-display text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">Ваша модель. Реальная деталь.</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#383C42]">Загрузите модель, настройте параметры печати и отправьте заявку. Мы проверим файл и согласуем окончательную стоимость.</p>
          <Link className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-7 text-sm font-bold text-white transition hover:bg-accentDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" href="#dannye-dlya-rascheta">Загрузить модель</Link>
        </div>
      </Container>
    </section>
    <Container size="xl" className="space-y-6 pt-7 sm:pt-9">
      <Breadcrumbs items={[{ href: "/", label: "Главная" }, { label: "3D-печать" }]} />
      <dl className="grid gap-4 border-y border-line py-5 md:grid-cols-3">{facts.map(([label, value]) => <div className="min-w-0" key={label}><dt className="text-xs font-bold uppercase tracking-[0.15em] text-accentDark">{label}</dt><dd className="mt-1 text-sm font-semibold leading-6 text-foreground">{value}</dd></div>)}</dl>
      <div className="scroll-mt-24" id="dannye-dlya-rascheta"><CustomOrderForm isAuthenticated={Boolean(user)} /></div>
    </Container>
  </main>;
}
