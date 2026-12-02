import Image from "next/image";
import Link from "next/link";
import { Badge, Card, EmptyState } from "@/components/ui";
import type { AdminProductDto } from "@/features/admin/products/product.service";
import { AdminProductDeleteButton } from "./AdminProductDeleteButton";

type AdminProductTableProps = {
  products: AdminProductDto[];
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

const actionButtonClass =
  "inline-flex h-9 items-center justify-center rounded-full border border-foreground bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surfaceMuted";

export function AdminProductTable({ products }: AdminProductTableProps) {
  if (products.length === 0) {
    return (
      <EmptyState
        action={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-accentDark"
            href="/admin/products/new"
          >
            Создать товар
          </Link>
        }
        description="Добавьте первый товар, чтобы он появился в публичном каталоге после публикации."
        title="Товаров пока нет"
      />
    );
  }

  return (
    <Card className="p-0">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-surfaceMuted text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Товар</th>
              <th className="px-5 py-4">Категория</th>
              <th className="px-5 py-4">Цена</th>
              <th className="px-5 py-4">Статус</th>
              <th className="px-5 py-4">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((product) => (
              <tr className="align-top" key={product.id}>
                <td className="px-5 py-4">
                  <div className="flex min-w-80 gap-4">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-line bg-surfaceMuted">
                      <Image
                        alt={product.title}
                        className="object-contain p-2"
                        fill
                        sizes="80px"
                        src={product.mainImage}
                      />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">{product.title}</p>
                      <p className="mt-1 text-sm text-muted">/{product.slug}</p>
                      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                        {product.shortDescription}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <Link
                    className="font-semibold text-accentDark underline-offset-4 hover:underline"
                    href={`/admin/categories/${product.category.id}`}
                  >
                    {product.category.name}
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <p className="font-bold text-foreground">
                    {priceFormatter.format(product.price)}
                  </p>
                </td>
                <td className="space-y-2 px-5 py-4">
                  <Badge variant={product.isPublished ? "success" : "warning"}>
                    {product.isPublished ? "Опубликован" : "Скрыт"}
                  </Badge>
                  {product.isFeatured ? <Badge>Рекомендуемый</Badge> : null}
                  <p className="text-sm text-muted">
                    {product.inStock ? "В наличии" : "Под заказ"}
                  </p>
                </td>
                <td className="space-y-3 px-5 py-4">
                  <Link
                    className={actionButtonClass}
                    href={`/admin/products/${product.id}`}
                  >
                    Редактировать
                  </Link>
                  {product.isPublished ? (
                    <Link
                      className="block text-sm font-semibold text-accentDark underline-offset-4 hover:underline"
                      href={`/product/${product.slug}`}
                    >
                      Открыть карточку
                    </Link>
                  ) : null}
                  <AdminProductDeleteButton
                    className={actionButtonClass}
                    orderItemCount={product.orderItemCount}
                    productId={product.id}
                    productTitle={product.title}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
