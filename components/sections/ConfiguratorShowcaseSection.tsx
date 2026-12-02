import Image from "next/image";
import { ActionLink, Container, SectionHeading } from "@/components/ui";

const options = ["Материалы PLA / PETG / ABS", "Цвет отображаемой модели", "Масштаб 50–200%", "Заполнение 10–100%", "Количество до 99 изделий", "Предварительная стоимость"];

export function ConfiguratorShowcaseSection() {
  return (
    <section className="bg-darkSurface py-20 text-onDark sm:py-24 lg:py-28" aria-labelledby="configurator-title">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:items-center lg:gap-16">
        <figure className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-white p-2 shadow-lift sm:p-3">
            <Image
              alt="Экран текущего конфигуратора с загруженной 3D-моделью, настройками печати и предварительной стоимостью"
              className="h-auto w-full rounded-lg"
              height={880}
              sizes="(min-width: 1024px) 52vw, 100vw"
              src="/images/studio/configurator-preview.png"
              width={1108}
            />
          </div>
          <figcaption className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-onDark/55">Реальный интерфейс / предпросмотр STL</figcaption>
        </figure>
        <div>
          <SectionHeading light eyebrow="Конфигуратор" title={<span id="configurator-title">Настройки печати — рядом с моделью.</span>} description="Загрузите STL или OBJ и сразу посмотрите, как выбранные параметры влияют на отображение модели и ориентировочную стоимость." />
          <ul className="mt-8 grid gap-x-7 gap-y-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {options.map((option) => <li className="flex items-start gap-3 text-sm leading-6 text-onDark/85" key={option}><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accentHighlight" aria-hidden="true" />{option}</li>)}
          </ul>
          <p className="mt-7 max-w-lg text-sm leading-6 text-onDark/60">Расчёт предварительный: окончательную цену назовём после проверки файла. 3MF можно отправить в заявке, но предпросмотр и автоматический расчёт для него пока недоступны.</p>
          <ActionLink className="mt-8 w-full sm:w-auto" href="/custom-order">Открыть конфигуратор</ActionLink>
        </div>
      </Container>
    </section>
  );
}
