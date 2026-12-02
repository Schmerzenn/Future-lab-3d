import type { ParsedModel } from "./model-parser";
import { PRICING_CONFIG } from "./pricing.config";
import { INFILL_OPTIONS, MODEL_UNIT_TO_MM, isModelUnit, isPrintColor, isPrintMaterial, type PrintSettings } from "./print-settings.types";

export type GeometryMetrics = {
  triangleCount: number;
  normalizedSurfaceArea: number;
  maxDimensionUnits?: number;
};

export type PriceEstimate = {
  unitRub: number;
  itemsRub: number;
  preparationRub: number;
  totalRub: number;
};

// Surface area is divided by the square of the longest dimension, so it is
// dimensionless. It is a shape proxy, not plastic volume or print mass.
export function measureGeometry(model: Pick<ParsedModel, "positions" | "dimensions" | "triangleCount">): GeometryMetrics {
  const longest = Math.max(...model.dimensions);
  if (!Number.isFinite(longest) || longest <= 0 || model.positions.length !== model.triangleCount * 9) {
    throw new RangeError("Некорректная геометрия модели");
  }

  let surfaceArea = 0;
  const p = model.positions;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i];
    const ay = p[i + 4] - p[i + 1];
    const az = p[i + 5] - p[i + 2];
    const bx = p[i + 6] - p[i];
    const by = p[i + 7] - p[i + 1];
    const bz = p[i + 8] - p[i + 2];
    surfaceArea += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2;
  }
  const normalizedSurfaceArea = surfaceArea / (longest * longest);
  if (!Number.isFinite(normalizedSurfaceArea) || normalizedSurfaceArea < 0) {
    throw new RangeError("Некорректная площадь поверхности модели");
  }
  return { triangleCount: model.triangleCount, normalizedSurfaceArea, maxDimensionUnits: longest };
}

// A deliberately illustrative formula: mesh complexity and normalized surface
// affect the base rate, infill is a coefficient, and scale uses a cubic proxy.
// A slicer and known file units are required for an actual production quote.
export function calculatePrice(settings: PrintSettings, geometry: GeometryMetrics): PriceEstimate {
  const { material, infillPercent, scalePercent, quantity } = settings;
  if (!isPrintMaterial(material) || !isPrintColor(settings.color) || !isModelUnit(settings.modelUnit ?? "mm") || !INFILL_OPTIONS.some((value) => value === infillPercent) ||
      !Number.isFinite(scalePercent) || scalePercent < PRICING_CONFIG.minScalePercent || scalePercent > PRICING_CONFIG.maxScalePercent ||
      !Number.isInteger(quantity) || quantity < PRICING_CONFIG.minQuantity || quantity > PRICING_CONFIG.maxQuantity ||
      !Number.isInteger(geometry.triangleCount) || geometry.triangleCount < 1 ||
      !Number.isFinite(geometry.normalizedSurfaceArea) || geometry.normalizedSurfaceArea < 0 ||
      (geometry.maxDimensionUnits !== undefined && (!Number.isFinite(geometry.maxDimensionUnits) || geometry.maxDimensionUnits <= 0))) {
    throw new RangeError("Некорректные параметры предварительного расчёта");
  }

  const complexityFactor = 1 + Math.min(Math.log2(geometry.triangleCount + 1) / 16, 1);
  const surfaceFactor = 1 + Math.min(geometry.normalizedSurfaceArea, 10) * 0.06;
  const infillFactor = 0.65 + (infillPercent / 100) * 0.7;
  const scaleFactor = (scalePercent / 100) ** 3;
  // Longest physical dimension is a bounded demo proxy, never a material volume estimate.
  const lengthMm = (geometry.maxDimensionUnits ?? 100) * MODEL_UNIT_TO_MM[settings.modelUnit ?? "mm"];
  const dimensionFactor = 0.5 + Math.min(lengthMm / 100, 4) * 0.5;
  // Round one unit to whole RUB first; the preparation fee is added once.
  const unitRub = Math.round(PRICING_CONFIG.materialBaseRub[material] * complexityFactor * surfaceFactor * infillFactor * scaleFactor * dimensionFactor);
  const itemsRub = unitRub * quantity;
  const totalRub = itemsRub + PRICING_CONFIG.preparationRub;
  if (![unitRub, itemsRub, totalRub].every((value) => Number.isSafeInteger(value) && value >= 0)) {
    throw new RangeError("Результат расчёта выходит за допустимые пределы");
  }
  return { unitRub, itemsRub, preparationRub: PRICING_CONFIG.preparationRub, totalRub };
}
