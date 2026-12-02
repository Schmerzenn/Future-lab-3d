import Link from "next/link";
import { Container } from "@/components/ui";
import { BrandIdentity } from "@/components/layout/BrandIdentity";

const navigation = [
  { href: "/catalog", label: "Каталог" },
  { href: "/custom-order", label: "3D-печать" },
  { href: "/delivery", label: "Доставка и оплата" }
];

const serviceLinks = [
  { href: "/cart", label: "Корзина" },
  { href: "/account", label: "Личный кабинет" }
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface text-foreground">
      <Container className="pb-8 pt-14 sm:pt-16">
        <div className="grid gap-10 border-b border-line pb-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <BrandIdentity footer />
            <p className="mt-5 max-w-xs text-sm leading-6 text-muted">Студия цифрового производства. Превращаем модели в реальные детали и помогаем выбрать параметры печати.</p>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Навигация</h2>
            <ul className="mt-5 grid gap-3 text-sm text-muted">
              {navigation.map(({ href, label }) => <li key={href}><Link className="transition hover:text-accentDark" href={href}>{label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Информация</h2>
            <ul className="mt-5 grid gap-3 text-sm text-muted">
              {serviceLinks.map(({ href, label }) => <li key={href}><Link className="transition hover:text-accentDark" href={href}>{label}</Link></li>)}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 pt-6 text-xs text-muted">
          <span>© 2026 Лаборатория будущего</span>
          <span>3D-печать по вашей модели и готовые изделия</span>
        </div>
      </Container>
    </footer>
  );
}
