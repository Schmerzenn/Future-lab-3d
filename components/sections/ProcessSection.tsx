import { Container, SectionHeading } from "@/components/ui";

const steps = [
  { number: "01", title: "Загрузите STL, OBJ или 3MF", text: "Выберите файл модели. STL и OBJ откроются в просмотрщике; 3MF можно приложить к заявке без предпросмотра." },
  { number: "02", title: "Выберите параметры печати", text: "Укажите материал, цвет, заполнение, масштаб и количество. Для STL и OBJ появится предварительная стоимость." },
  { number: "03", title: "Отправьте заявку", text: "Специалист проверит модель и подтвердит итоговую стоимость и срок до производства." }
];

export function ProcessSection() {
  return (
    <section className="scroll-mt-36 border-y border-line bg-surface py-20 sm:py-24 lg:py-28 xl:scroll-mt-20" id="how-it-works" aria-labelledby="process-title">
      <Container>
        <SectionHeading eyebrow="Как это работает" title={<span id="process-title">Три шага от модели до производства.</span>} />
        <ol className="mt-12 grid border-t border-line md:grid-cols-3">
          {steps.map(({ number, title, text }) => (
            <li className="border-b border-line py-7 md:border-b-0 md:border-r md:px-7 md:py-9 md:first:pl-0 md:last:border-r-0 md:last:pr-0" key={number}>
              <span className="font-mono text-sm font-bold text-accentDark">/ {number}</span>
              <h3 className="mt-8 font-display text-2xl font-bold leading-tight tracking-[-0.04em]">{title}</h3>
              <p className="mt-4 max-w-sm text-sm leading-6 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
