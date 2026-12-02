import type { PrintMaterial } from "./print-settings.types";

// Demonstration rates in RUB; these are not production tariffs.
export const PRICING_CONFIG = {
  materialBaseRub: {
    PLA: 240,
    PETG: 300,
    ABS: 360
  } satisfies Record<PrintMaterial, number>,
  preparationRub: 350,
  minScalePercent: 50,
  maxScalePercent: 200,
  minQuantity: 1,
  maxQuantity: 99
} as const;
