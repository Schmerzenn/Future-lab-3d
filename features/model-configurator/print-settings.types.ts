export const PRINT_MATERIALS = ["PLA", "PETG", "ABS"] as const;
export type PrintMaterial = (typeof PRINT_MATERIALS)[number];

export const PRINT_COLORS = {
  "Белый": "#eeeeee",
  "Чёрный": "#303035",
  "Серый": "#9996a5",
  "Красный": "#d94b4b",
  "Синий": "#3e6cc6",
  "Зелёный": "#4f9b67"
} as const;
export type PrintColor = keyof typeof PRINT_COLORS;

export const INFILL_OPTIONS = [10, 20, 50, 100] as const;
export type InfillPercent = (typeof INFILL_OPTIONS)[number];
export const MODEL_UNITS = ["mm", "cm", "in"] as const;
export type ModelUnit = (typeof MODEL_UNITS)[number];
export const MODEL_UNIT_TO_MM: Record<ModelUnit, number> = { mm: 1, cm: 10, in: 25.4 };
export function isModelUnit(value: string): value is ModelUnit { return MODEL_UNITS.some((unit) => unit === value); }

export type PrintSettings = {
  material: PrintMaterial;
  color: PrintColor;
  infillPercent: InfillPercent;
  scalePercent: number;
  quantity: number;
  modelUnit?: ModelUnit;
};

export function isPrintMaterial(value: string): value is PrintMaterial {
  return PRINT_MATERIALS.some((material) => material === value);
}

export function isPrintColor(value: string): value is PrintColor {
  return Object.prototype.hasOwnProperty.call(PRINT_COLORS, value);
}
