import { Container } from "@/components/ui";

const items = ["Форматы файлов:", "STL", "OBJ", "3MF"];

export function MaterialsStripSection() {
  return (
    <section className="bg-foreground py-5 text-white md:py-7">
      <Container>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 md:justify-between">
          {items.map((item) => (
            <span
              className="font-display text-2xl font-black uppercase tracking-tight text-white md:text-4xl"
              key={item}
            >
              {item}
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
