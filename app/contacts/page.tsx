import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { CustomOrderCtaSection } from "@/components/sections";
import { Container } from "@/components/ui";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  description: "Отправьте 3D-модель на расчёт или оформите заказ из каталога. Статус заявок доступен в личном кабинете.",
  path: "/contacts",
  title: "Как отправить заявку"
});

export default function ContactsPage() {
  return (
    <main>
      <section className="page-main pb-10 sm:pb-14">
        <Container size="xl">
          <div className="page-content-stack">
            <Breadcrumbs items={[{ href: "/", label: "Главная" }, { label: "Как отправить заявку" }]} />

            <section className="relative min-h-[260px] overflow-hidden rounded-[2rem] bg-surfaceMuted sm:min-h-[360px] lg:min-h-[440px]">
              <Image
                alt=""
                className="object-cover"
                fill
                priority
                sizes="(min-width: 1280px) 1240px, 100vw"
                src="/images/banner/contact.png"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/5" />
              <div className="relative z-10 flex min-h-[260px] max-w-3xl flex-col justify-end p-6 text-white sm:min-h-[360px] sm:p-8 lg:min-h-[440px] lg:p-10">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/70">Заявка на 3D-печать</p>
                <h1 className="mt-4 max-w-3xl font-display text-4xl font-black leading-tight text-white sm:text-6xl">
                  Расскажите нам о вашем проекте.
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-7 text-white/80">
                  Загрузите модель и параметры печати. Мы проверим заявку и сообщим итоговую стоимость.
                </p>
              </div>
            </section>

            <section className="grid gap-6 border-y border-line py-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] md:gap-10 md:py-12">
              <div>
                <h2 className="font-display text-3xl font-black text-foreground sm:text-5xl">Отправить модель на расчёт</h2>
                <p className="mt-4 max-w-2xl text-base leading-8 text-muted">
                  Прикрепите STL, OBJ или 3MF-файл, укажите материал, количество и свои контактные данные в форме заявки.
                </p>
                <Link
                  className="mt-7 inline-flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-sm font-bold text-white transition hover:bg-[#605858] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                  href="/custom-order"
                >
                  Перейти к заявке
                </Link>
              </div>
              <div className="border-t border-line pt-6 md:border-l md:border-t-0 md:pl-10 md:pt-0">
                <h2 className="font-display text-2xl font-black text-foreground">Готовые изделия</h2>
                <p className="mt-4 text-sm leading-7 text-muted">
                  Выберите изделие в каталоге и оформите заказ. Авторизованные пользователи могут проверить его статус в личном кабинете.
                </p>
                <div className="mt-5 flex flex-wrap gap-4 text-sm font-bold text-accentDark">
                  <Link className="underline underline-offset-4" href="/catalog">Смотреть каталог</Link>
                  <Link className="underline underline-offset-4" href="/account">Личный кабинет</Link>
                </div>
              </div>
            </section>
          </div>
        </Container>
      </section>
      <CustomOrderCtaSection />
    </main>
  );
}
