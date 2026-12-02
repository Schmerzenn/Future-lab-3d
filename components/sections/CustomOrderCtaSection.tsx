import { ActionLink, Container } from "@/components/ui";

export function CustomOrderCtaSection() {
  return (
    <section className="bg-accent py-16 text-white sm:py-20" aria-labelledby="closing-cta-title">
      <Container className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Ваш проект — следующий</p>
          <h2 id="closing-cta-title" className="mt-4 max-w-4xl font-display text-4xl font-bold leading-[1.02] tracking-[-0.05em] sm:text-5xl lg:text-6xl">Есть модель? Давайте напечатаем.</h2>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">Начните с файла и параметров печати. Мы вернёмся с подтверждённой стоимостью после проверки модели.</p>
        </div>
        <ActionLink className="w-full sm:w-fit" href="/custom-order" variant="light">Загрузить 3D-модель</ActionLink>
      </Container>
    </section>
  );
}
