import Image from "next/image";
import { Container, SectionHeading } from "@/components/ui";

export function ApplicationsSection() {
  return (
    <section className="border-t border-line bg-surface py-20 sm:py-24 lg:py-28" aria-labelledby="applications-title">
      <Container>
        <SectionHeading eyebrow="Применение" title={<span id="applications-title">Где применяется 3D-печать</span>} description="От проверки идеи до детали, которая каждый день работает в готовом изделии." />
        <div className="mt-12 grid gap-5 lg:grid-cols-12 lg:grid-rows-2">
          <article className="overflow-hidden rounded-2xl bg-[#e9e9e4] lg:col-span-7 lg:row-span-2">
            <div className="relative aspect-[1.5] lg:aspect-[1.25]">
              <Image alt="3D-печатный прототип корпуса электронного устройства" className="object-contain p-7 sm:p-12" fill sizes="(min-width: 1024px) 55vw, 100vw" src="/demo-products/generated/maket-korpusa-pulta-upravleniya.png" />
            </div>
            <div className="border-t border-foreground/10 p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold tracking-[-0.04em] sm:text-3xl">Проверить форму до запуска серии.</h3>
              <p className="mt-3 max-w-lg text-sm leading-6 text-muted">Макеты и корпуса помогают оценить эргономику, посадку и внешний вид будущего изделия.</p>
            </div>
          </article>
          <article className="grid min-h-[220px] overflow-hidden rounded-2xl bg-[#e5e7e4] sm:grid-cols-[1fr_0.9fr] lg:col-span-5">
            <div className="flex flex-col justify-end p-6 sm:p-7">
              <h3 className="font-display text-2xl font-bold tracking-[-0.04em]">Функциональные детали.</h3>
              <p className="mt-3 text-sm leading-6 text-muted">Крепления, держатели и небольшие компоненты под конкретную задачу.</p>
            </div>
            <div className="relative min-h-[180px] sm:min-h-full">
              <Image alt="3D-печатная функциональная деталь для крепления кабеля" className="object-contain p-5" fill sizes="(min-width: 1024px) 20vw, 50vw" src="/demo-products/generated/klipsa-kabelnogo-kanala.png" />
            </div>
          </article>
          <article className="grid min-h-[220px] overflow-hidden rounded-2xl bg-[#f0e5dc] sm:grid-cols-[1fr_0.9fr] lg:col-span-5">
            <div className="flex flex-col justify-end p-6 sm:p-7">
              <h3 className="font-display text-2xl font-bold tracking-[-0.04em]">Декоративные объекты.</h3>
              <p className="mt-3 text-sm leading-6 text-muted">Необычная геометрия для интерьера и персональных проектов.</p>
            </div>
            <div className="relative min-h-[180px] sm:min-h-full">
              <Image alt="Декоративная 3D-печатная ваза с ажурной структурой" className="object-contain p-5" fill sizes="(min-width: 1024px) 20vw, 50vw" src="/demo-products/generated/interernaya-vaza-voronoi.png" />
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}
