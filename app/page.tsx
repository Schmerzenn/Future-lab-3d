import type { Metadata } from "next";
import {
  ConfiguratorShowcaseSection,
  CapabilitiesSection,
  FeaturedProductsSection,
  HeroSection,
  HomeClosingSection,
  HomeFaqSection,
} from "@/components/sections";
import { getHomePageData } from "@/features/home/home.service";
import { getWishlistedProductIds } from "@/features/wishlist/wishlist.service";
import { getCurrentUser } from "@/lib/auth";
import { createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = createPageMetadata({
  description:
    "Лаборатория будущего: загрузите 3D-модель, настройте материал, цвет и параметры печати. Получите предварительную стоимость и отправьте заявку на производство.",
  image: "/images/studio/hero-wide-banner.png",
  path: "/",
  title: "От цифровой модели — к реальной детали | Лаборатория будущего"
});

export default async function HomePage() {
  const [{ featuredProducts }, user] = await Promise.all([
    getHomePageData(),
    getCurrentUser()
  ]);
  const wishlistedProductIds = await getWishlistedProductIds(
    user?.id,
    featuredProducts.map((product) => product.id)
  );

  return (
    <main>
      <HeroSection />
      <CapabilitiesSection />
      <ConfiguratorShowcaseSection />
      <FeaturedProductsSection
        isAuthenticated={Boolean(user)}
        products={featuredProducts}
        wishlistedProductIds={wishlistedProductIds}
      />
      <HomeFaqSection />
      <HomeClosingSection />
    </main>
  );
}
