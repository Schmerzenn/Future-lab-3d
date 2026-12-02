import { PRICING_CONFIG } from "../pricing.config";
import {
  INFILL_OPTIONS,
  PRINT_COLORS,
  PRINT_MATERIALS,
  type InfillPercent,
  type PrintColor,
  type PrintMaterial
} from "../print-settings.types";

type Props = {
  color: string;
  infillPercent: InfillPercent;
  material: string;
  onColorChange: (color: PrintColor) => void;
  onInfillChange: (infill: InfillPercent) => void;
  onMaterialChange: (material: PrintMaterial) => void;
  onQuantityChange: (quantity: number) => void;
  onScaleChange: (scale: number) => void;
  quantity: number;
  scalePercent: number;
};

export function PrintSettingsPanel({
  color,
  infillPercent,
  material,
  onColorChange,
  onInfillChange,
  onMaterialChange,
  onQuantityChange,
  onScaleChange,
  quantity,
  scalePercent
}: Props) {
  return (
    <div aria-label="Параметры печати" className="space-y-5 rounded-2xl border border-[#D6D9E0] bg-[#F7F7F8] p-4 sm:p-5">
      <h3 className="text-lg font-bold text-foreground">Параметры печати</h3>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-foreground">Материал</legend>
        <div className="flex flex-wrap gap-2">
          {PRINT_MATERIALS.map((option) => (
            <label className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${material === option ? "border-foreground bg-foreground text-white" : "border-[#D6D9E0] bg-white text-foreground"}`} key={option}>
              <input checked={material === option} className="sr-only" name="preview-material" onChange={() => onMaterialChange(option)} type="radio" value={option} />
              {option}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-foreground">Цвет печати</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(Object.entries(PRINT_COLORS) as [PrintColor, string][]).map(([name, hex]) => (
            <button aria-pressed={color === name} className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left text-xs font-semibold text-foreground ${color === name ? "border-foreground bg-white ring-2 ring-foreground/15" : "border-[#D6D9E0] bg-white"}`} key={name} onClick={() => onColorChange(name)} type="button">
              <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
              {name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-foreground">Заполнение модели</legend>
        <div className="flex flex-wrap gap-2">
          {INFILL_OPTIONS.map((option) => (
            <label className={`cursor-pointer rounded-full border px-3 py-2 text-sm font-semibold ${infillPercent === option ? "border-foreground bg-foreground text-white" : "border-[#D6D9E0] bg-white text-foreground"}`} key={option}>
              <input checked={infillPercent === option} className="sr-only" name="preview-infill" onChange={() => onInfillChange(option)} type="radio" value={option} />
              {option}%
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label className="flex justify-between text-sm font-semibold text-foreground" htmlFor="print-scale">
          <span>Масштаб модели</span><output htmlFor="print-scale">{scalePercent}%</output>
        </label>
        <input className="w-full accent-foreground" id="print-scale" max={PRICING_CONFIG.maxScalePercent} min={PRICING_CONFIG.minScalePercent} onChange={(event) => onScaleChange(Number(event.target.value))} step="1" type="range" value={scalePercent} />
        <div className="flex justify-between text-xs text-muted"><span>50%</span><span>200%</span></div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-foreground">Количество изделий</p>
        <div className="flex items-center gap-3">
          <button aria-label="Уменьшить количество" className="h-10 w-10 rounded-full border border-[#D6D9E0] bg-white text-xl font-semibold disabled:opacity-40" disabled={quantity <= PRICING_CONFIG.minQuantity} onClick={() => onQuantityChange(quantity - 1)} type="button">−</button>
          <output aria-live="polite" className="min-w-8 text-center text-lg font-bold text-foreground">{quantity}</output>
          <button aria-label="Увеличить количество" className="h-10 w-10 rounded-full border border-[#D6D9E0] bg-white text-xl font-semibold disabled:opacity-40" disabled={quantity >= PRICING_CONFIG.maxQuantity} onClick={() => onQuantityChange(quantity + 1)} type="button">+</button>
        </div>
      </div>
    </div>
  );
}
