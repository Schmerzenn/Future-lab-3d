import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Container } from "@/components/ui";
import { CheckoutPageClient } from "@/features/checkout/components/CheckoutPageClient";

export const metadata: Metadata = {
  title: "Оформление заказа",
  description: "Оформление заказа на готовые изделия 3D-печати."
};

export default function CheckoutPage() {
  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container size="xl">
        <div className="page-content-stack">
          <Breadcrumbs
            items={[
              { href: "/", label: "Главная" },
              { href: "/cart", label: "Корзина" },
              { label: "Оформление заказа" }
            ]}
          />

          <section className="rounded-[2rem] border border-line bg-surface/80 p-6 shadow-soft sm:p-8">
            <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
              Оформление заказа
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Заполните контакты, выберите способ доставки и удобный вариант
              оплаты. После отправки менеджер подтвердит заказ и передаст его в
              работу.
            </p>
          </section>

          <CheckoutPageClient />
        </div>
      </Container>
    </main>
  );
}
