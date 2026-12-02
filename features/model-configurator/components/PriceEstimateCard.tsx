import type { PriceEstimate } from "../pricing";

type Props = {
  estimate: PriceEstimate | null;
  unavailableReason: string;
};

const rubles = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

export function PriceEstimateCard({ estimate, unavailableReason }: Props) {
  const amount = (value: number | undefined) => value === undefined ? "—" : `${rubles.format(value)} ₽`;

  return (
    <div aria-label="Предварительная стоимость" className="space-y-3 rounded-2xl border border-accent/30 bg-accentSoft/50 p-4 sm:p-5">
      <h3 className="font-display text-lg font-black text-foreground">Предварительная стоимость</h3>
      <dl className="space-y-2 text-sm text-foreground">
        <div className="flex justify-between gap-3"><dt>Одно изделие</dt><dd className="font-semibold">{amount(estimate?.unitRub)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Все экземпляры</dt><dd className="font-semibold">{amount(estimate?.itemsRub)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Подготовка заказа</dt><dd className="font-semibold">{amount(estimate?.preparationRub)}</dd></div>
        <div className="flex justify-between gap-3 border-t border-accent/20 pt-3 text-lg font-black text-accentDark"><dt>Итого</dt><dd aria-live="polite">{amount(estimate?.totalRub)}</dd></div>
      </dl>
      {!estimate ? <p className="text-sm text-muted">{unavailableReason}</p> : null}
      <p className="text-xs leading-5 text-muted">Предварительный расчёт. Окончательная стоимость определяется после проверки 3D-модели специалистом.</p>
      <p className="text-xs leading-5 text-muted">Демонстрационная формула учитывает геометрию, выбранные единицы исходной модели, масштаб и заполнение. Она не определяет массу пластика, расход поддержек и точную цену печати.</p>
    </div>
  );
}
