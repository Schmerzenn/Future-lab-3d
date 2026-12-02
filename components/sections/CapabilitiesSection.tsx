import { Container, SectionHeading } from "@/components/ui";

const capabilities = [
  { title: "Просмотр STL и OBJ", description: "Откройте модель в браузере, поверните её и проверьте габариты до отправки заявки." },
  { title: "Настройки печати", description: "Выберите материал, цвет, заполнение, масштаб и количество экземпляров." },
  { title: "Предварительный расчёт стоимости", description: "Увидите ориентировочную сумму. Итоговую цену подтвердит специалист после проверки модели." }
];

export function CapabilitiesSection() {
  return (
    <section className="py-20 sm:py-24 lg:py-28" aria-labelledby="capabilities-title">
      <Container>
        <SectionHeading eyebrow="Возможности" title={<span id="capabilities-title">От файла до заявки — в одном месте.</span>} description="Инструменты помогают подготовить запрос на печать и понять параметры изделия до общения со специалистом." />
        <div className="mt-12 grid border-t border-line md:grid-cols-3">
          {capabilities.map(({ title, description }) => (
            <article className="border-b border-line py-7 md:border-b-0 md:border-r md:px-7 md:py-9 md:first:pl-0 md:last:border-r-0 md:last:pr-0" key={title}>
              <h3 className="max-w-xs font-display text-2xl font-bold leading-tight tracking-[-0.04em]">{title}</h3>
              <p className="mt-4 max-w-xs text-sm leading-6 text-muted">{description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
