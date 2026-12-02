import { ActionLink, Container } from "@/components/ui";

export function HomeClosingSection() {
  return (
    <section className="bg-accent py-16 text-white sm:py-20" aria-labelledby="closing-cta-title">
      <Container className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Ваш проект / следующий шаг</p>
          <h2 id="closing-cta-title" className="mt-4 max-w-4xl font-display text-4xl font-bold leading-[1.02] tracking-[-0.05em] sm:text-5xl lg:text-6xl">Есть 3D-модель? Начните с неё.</h2>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">Загрузите файл, выберите параметры и отправьте заявку. Стоимость подтвердим после проверки модели.</p>
        </div>
        <ActionLink className="w-full sm:w-fit" href="/custom-order" variant="light">Настроить печать</ActionLink>
      </Container>
    </section>
  );
}
