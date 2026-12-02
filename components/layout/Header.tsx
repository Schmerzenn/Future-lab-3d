import Link from "next/link";
import { Container } from "@/components/ui";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { BrandIdentity } from "@/components/layout/BrandIdentity";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { CartHeaderCounter } from "@/features/cart/components/CartHeaderCounter";
import { WishlistHeaderCounter } from "@/features/wishlist/components/WishlistHeaderCounter";
import { getWishlistCount } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";
import { canAccessAdmin } from "@/lib/roles";

const navigation = [
  { href: "/catalog", label: "Каталог" },
  { href: "/custom-order", label: "3D-печать" },
  { href: "/delivery", label: "Доставка и оплата" }
];

const headerIconLinkClass =
  "inline-flex size-6 items-center justify-center text-foreground transition hover:opacity-65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

function MenuIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M20 21a8 8 0 0 0-16 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function AdminPanelIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 3 4.5 6v5.5c0 4.5 3 7.8 7.5 9.5 4.5-1.7 7.5-5 7.5-9.5V6L12 3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M9 12h6M12 9v6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M20.8 5.8a5.5 5.5 0 0 0-7.8 0L12 6.8l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-6.4 1-1a5.5 5.5 0 0 0 0-7.8Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export async function Header() {
  const user = await getCurrentUser();
  const wishlistCount = user ? await getWishlistCount(user.id) : 0;
  const mobileAccountLinks = user
    ? [
        { href: "/account", label: "Профиль" },
        { href: "/account/requests", label: "Мои заявки" },
        ...(canAccessAdmin(user.role)
          ? [{ href: "/admin", label: "Панель админки" }]
          : []),
        { href: "/wishlist", label: "Избранное" }
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <Container className="flex min-h-[72px] items-center gap-3 py-3 lg:gap-4">
        <MobileMenu>
          <summary
            aria-label="Открыть меню"
            className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-xl border border-line bg-surfaceMuted text-foreground transition hover:bg-foreground hover:text-white [&::-webkit-details-marker]:hidden"
          >
            <MenuIcon />
          </summary>
          <div className="absolute left-0 top-12 z-50 w-[min(88vw,22rem)] rounded-[20px] border border-line bg-surface p-4 shadow-lift">
            <nav className="grid gap-1 text-sm font-semibold text-foreground">
              {navigation.map((item) => (
                <Link
                  className="rounded-full px-4 py-2.5 transition hover:bg-surfaceMuted"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 border-t border-line pt-3">
              <div className="grid gap-2">
                {user ? (
                  mobileAccountLinks.map((item) => (
                    <Link
                      className="rounded-full border border-line px-4 py-2.5 text-sm font-bold transition hover:bg-foreground hover:text-white"
                      href={item.href}
                      key={item.href}
                    >
                      {item.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    className="rounded-full border border-line px-4 py-2.5 text-sm font-bold transition hover:bg-foreground hover:text-white"
                    href="/login"
                  >
                    Войти
                  </Link>
                )}
              </div>
              {user ? (
                <div className="mt-3">
                  <LogoutButton />
                </div>
              ) : null}
            </div>
          </div>
        </MobileMenu>

        <BrandIdentity />

        <nav
          aria-label="Основная навигация"
          className="ml-auto hidden shrink-0 items-center gap-1 text-xs font-semibold text-foreground xl:flex xl:gap-1 xl:text-sm"
        >
          {navigation.map((item) => (
            <Link
              className="whitespace-nowrap rounded-full px-2 py-2 transition hover:bg-surfaceMuted xl:px-2.5"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center justify-end gap-4 xl:ml-4">
          <div className="hidden items-center gap-4 xl:flex">
            {user ? (
              <>
                {canAccessAdmin(user.role) ? (
                  <Link
                    aria-label="Панель админки"
                    className={headerIconLinkClass}
                    href="/admin"
                    title="Панель админки"
                  >
                    <AdminPanelIcon />
                  </Link>
                ) : null}
                <Link
                  aria-label="Профиль"
                  className={headerIconLinkClass}
                  href="/account"
                  title="Профиль"
                >
                  <ProfileIcon />
                </Link>
                <Link
                  aria-label="Избранное"
                  className={`${headerIconLinkClass} relative`}
                  href="/wishlist"
                  title="Избранное"
                >
                  <HeartIcon />
                  <WishlistHeaderCounter initialCount={wishlistCount} />
                </Link>
              </>
            ) : (
              <Link
                aria-label="Войти"
                className={headerIconLinkClass}
                href="/login"
                title="Войти"
              >
                <ProfileIcon />
              </Link>
            )}
          </div>
          <CartHeaderCounter />
        </div>
      </Container>
    </header>
  );
}
