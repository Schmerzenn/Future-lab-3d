import { Badge, Card, Container } from "@/components/ui";

const benefits = [
  {
    label: "Материалы",
    title: "PLA, PETG, ABS",
    text: "Подберем материал, цвет и размер под назначение изделия."
  },
  {
    label: "Сроки",
    title: "Оценка времени печати",
    text: "В карточках указан ориентир по времени печати, а точный срок подтверждается при оформлении."
  },
  {
    label: "Кастом",
    title: "Заказ по своей модели",
    text: "Можно отправить STL, OBJ или 3MF-файл и получить расчет под конкретную задачу."
  },
  {
    label: "Качество",
    title: "Контроль перед выдачей",
    text: "Готовое изделие проверяется перед передачей клиенту."
  }
];

export function BenefitsSection() {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <div className="max-w-2xl space-y-3">
          <Badge variant="neutral">Почему этот магазин</Badge>
          <h2 className="font-display text-3xl font-black text-foreground sm:text-4xl">
            Преимущества, важные именно для 3D-печати
          </h2>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => (
            <Card className="h-full" key={benefit.label} variant="muted">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accentDark">
                {benefit.label}
              </p>
              <h3 className="mt-4 font-display text-xl font-black text-foreground">
                {benefit.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-muted">{benefit.text}</p>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
