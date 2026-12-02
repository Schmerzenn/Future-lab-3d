import { Container, SectionHeading } from "@/components/ui";

const questions = [
  { question: "Какие форматы файлов поддерживаются?", answer: "Можно отправить STL, OBJ или 3MF. Предпросмотр в браузере и предварительный расчёт доступны для STL и OBJ; 3MF отправляется без предпросмотра." },
  { question: "Можно ли сразу узнать точную стоимость?", answer: "Конфигуратор показывает предварительную стоимость для STL и OBJ. Окончательную цену специалист подтвердит после проверки геометрии и параметров производства." },
  { question: "Чем отличаются PLA, PETG и ABS?", answer: "PLA подходит для многих макетов и декоративных изделий. PETG часто выбирают для функциональных деталей, ABS — для задач, где важны его свойства. Подходящий материал зависит от условий использования изделия." },
  { question: "Можно ли заказать печать без собственной модели?", answer: "Да. Выберите готовое изделие в каталоге и оформите обычный заказ через корзину." },
  { question: "Как передаются файлы модели?", answer: "Файл прикрепляется к заявке и хранится вне публичной папки сайта. Сотрудники получают доступ через защищённый маршрут. Вместо файла можно указать ссылку на модель." }
];

export function HomeFaqSection() {
  return (
    <section className="py-20 sm:py-24 lg:py-28" aria-labelledby="faq-title">
      <Container className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
        <SectionHeading eyebrow="Вопросы" title={<span id="faq-title">Коротко о главном.</span>} description="Что стоит знать перед отправкой модели на печать." />
        <div className="border-t border-line">
          {questions.map(({ question, answer }) => (
            <details className="group border-b border-line" key={question}>
              <summary className="flex min-h-[76px] cursor-pointer list-none items-center justify-between gap-5 py-5 text-left font-display text-base font-bold leading-snug tracking-[-0.02em] marker:hidden hover:text-accentDark sm:text-lg [&::-webkit-details-marker]:hidden">
                {question}
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-xl font-normal text-accent transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-2xl pb-6 pr-10 text-sm leading-7 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
