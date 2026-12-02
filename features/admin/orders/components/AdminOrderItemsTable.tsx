import Link from "next/link";
import { Card } from "@/components/ui";
import type { AdminOrderDetailItemDto } from "@/features/admin/orders/order.service";

type AdminOrderItemsTableProps = {
  items: AdminOrderDetailItemDto[];
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  currency: "RUB",
  maximumFractionDigits: 0,
  style: "currency"
});

export function AdminOrderItemsTable({ items }: AdminOrderItemsTableProps) {
  return (
    <Card className="p-0">
      <div className="border-b border-line p-5">
        <h2 className="font-display text-2xl font-black text-foreground">
          Позиции заказа
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-surfaceMuted text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Товар</th>
              <th className="px-5 py-4">Параметры</th>
              <th className="px-5 py-4">Количество</th>
              <th className="px-5 py-4">Цена</th>
              <th className="px-5 py-4">Сумма</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr className="align-top" key={item.id}>
                <td className="px-5 py-4">
                  <p className="font-bold text-foreground">{item.titleSnapshot}</p>
                  <p className="mt-1 text-sm text-muted">/{item.slugSnapshot}</p>
                  <Link
                    className="mt-2 inline-flex text-sm font-semibold text-accentDark underline-offset-4 hover:underline"
                    href={`/product/${item.product.slug}`}
                  >
                    Открыть карточку
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <dl className="space-y-1 text-sm">
                    <div>
                      <dt className="inline text-muted">Материал: </dt>
                      <dd className="inline font-semibold text-foreground">
                        {item.material ?? "Не указан"}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-muted">Цвет: </dt>
                      <dd className="inline font-semibold text-foreground">
                        {item.color ?? "Не указан"}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-muted">Размер: </dt>
                      <dd className="inline font-semibold text-foreground">
                        {item.size ?? "Не указан"}
                      </dd>
                    </div>
                  </dl>
                </td>
                <td className="px-5 py-4 font-bold text-foreground">
                  {item.quantity}
                </td>
                <td className="px-5 py-4 font-semibold text-foreground">
                  {priceFormatter.format(item.priceSnapshot)}
                </td>
                <td className="px-5 py-4 font-bold text-foreground">
                  {priceFormatter.format(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

