import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui";
import { cn } from "@/components/ui/cn";
import type { CategoryDto } from "@/features/catalog/catalog.types";

type CategoryHighlightsSectionProps = {
  categories: CategoryDto[];
};

export function CategoryHighlightsSection({
  categories
}: CategoryHighlightsSectionProps) {
  const highlightedCategories = [
    ...categories.filter((category) => category.slug !== "prototipy").slice(0, 3),
    categories.find((category) => category.slug === "figurki")
  ].filter((category): category is CategoryDto => Boolean(category));
  const layout = [
    "lg:col-span-5",
    "lg:col-span-7",
    "lg:col-span-7",
    "lg:col-span-5"
  ];

  return (
    <section className="py-16 sm:py-20">
      <Container>
        <div className="rounded-[40px] bg-[#f4f6f9] px-5 py-10 text-center sm:px-8 md:p-[70px]">
          <h2 className="font-display text-[32px] font-black uppercase leading-[1.05] tracking-[-0.03em] text-foreground md:text-5xl">
            Что можно напечатать
          </h2>

          <div className="mt-8 grid gap-4 lg:grid-cols-12">
            {highlightedCategories.map((category, index) => (
              <Link
                className={cn(
                  "group relative min-h-[190px] overflow-hidden rounded-[20px] bg-surface text-left transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                  layout[index] ?? "lg:col-span-6"
                )}
                href={`/catalog/${category.slug}`}
                key={category.id}
              >
                <div className="relative z-10 max-w-[58%] p-6 sm:p-8">
                  <h3 className="font-display text-2xl font-black text-foreground sm:text-3xl">
                    {category.name}
                  </h3>
                  <p className="mt-3 hidden text-sm leading-6 text-muted sm:block">
                    {category.description}
                  </p>
                </div>
                <div className="absolute inset-y-0 right-0 w-[52%]">
                  {category.image ? (
                    <Image
                      alt={category.name}
                      className="object-contain object-center p-5 transition duration-300 group-hover:scale-105"
                      fill
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      src={category.image}
                    />
                  ) : (
                    <div className="grid h-full place-items-center font-display text-5xl font-black text-black/20">
                      3D
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>

          <Link
            className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-foreground px-8 text-sm font-bold text-white transition hover:bg-[#605858]"
            href="/catalog"
          >
            Все категории
          </Link>
        </div>
      </Container>
    </section>
  );
}
