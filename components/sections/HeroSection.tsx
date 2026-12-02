import Image from "next/image";
import { ActionLink, Container } from "@/components/ui";

export function HeroSection() {
  return (
    <section className="relative isolate w-full overflow-hidden bg-[#191b1e] text-white" aria-labelledby="home-hero-title">
      <div className="absolute inset-x-0 bottom-0 h-[38%] sm:h-[45%] lg:inset-0 lg:h-full">
        <Image
          alt=""
          className="object-cover object-[72%_center] xl:object-center"
          fill
          priority
          sizes="100vw"
          src="/images/studio/hero-wide-banner.png"
        />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#191b1e] via-[#191b1e]/95 to-[#191b1e]/10 lg:bg-gradient-to-r lg:from-[#191b1e]/90 lg:via-[#191b1e]/55 lg:to-transparent" />
      <Container className="relative z-10 flex min-h-[740px] flex-col justify-start pb-[250px] pt-10 sm:min-h-[690px] sm:pb-[280px] sm:pt-12 lg:min-h-[600px] lg:justify-center lg:py-16">
        <div className="max-w-[650px]">
          <p className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/85 sm:text-xs">
            <span aria-hidden="true" className="h-px w-7 shrink-0 bg-accentHighlight" />
            Студия цифрового производства
          </p>
          <h1 id="home-hero-title" className="mt-6 font-display text-[clamp(2.45rem,7vw,4rem)] font-bold leading-[1.05] tracking-[-0.055em] sm:mt-7 lg:text-[clamp(3.1rem,4vw,4.1rem)]">
            От цифровой модели — к <span className="text-[#ff895d]">реальной детали.</span>
          </h1>
          <p className="mt-5 max-w-[560px] text-sm leading-6 text-white/85 sm:mt-6 sm:text-base sm:leading-7">
            Загрузите 3D-модель, настройте материал, цвет и параметры печати. Получите предварительную стоимость и отправьте заявку на производство.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <ActionLink className="w-full sm:w-auto" href="/custom-order">Загрузить 3D-модель</ActionLink>
            <ActionLink className="w-full sm:w-auto" href="/catalog" variant="light">Смотреть каталог</ActionLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
