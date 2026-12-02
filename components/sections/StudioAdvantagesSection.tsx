import { Container, SectionHeading } from "@/components/ui";

const advantages = [
  { title: "Модель под контролем", text: "Посмотрите STL и OBJ в браузере, проверьте габариты и измените масштаб до отправки файла." },
  { title: "Настройки без догадок", text: "Материал, цвет, заполнение и количество фиксируются в заявке вместе с моделью." },
  { title: "Честная оценка", text: "Предварительный расчёт помогает сориентироваться. Финальную стоимость подтверждает специалист после проверки геометрии." }
];

export function StudioAdvantagesSection() {
  return (
    <section className="bg-[#202521] py-20 text-white sm:py-24 lg:py-28" aria-labelledby="advantages-title">
      <Container>
        <SectionHeading light eyebrow="Преимущества" title={<span id="advantages-title">Цифровой сервис с вниманием к реальному изделию.</span>} />
        <div className="mt-12 grid border-t border-white/20 md:grid-cols-3">
          {advantages.map((advantage) => (
            <div className="border-b border-white/20 py-7 md:border-b-0 md:border-r md:px-7 md:py-9 md:first:pl-0 md:last:border-r-0 md:last:pr-0" key={advantage.title}>
              <h3 className="max-w-xs font-display text-2xl font-bold tracking-[-0.03em]">{advantage.title}</h3>
              <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">{advantage.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
