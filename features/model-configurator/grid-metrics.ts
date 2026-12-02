import { MODEL_UNIT_TO_MM, type ModelUnit } from "./print-settings.types";
export type GridMetrics = { step: number; stepMm: number; size: number; divisions: number; floorY: number; unitToMm: number };

// STL/OBJ coordinates are unitless unless the file creator supplies external metadata.
export function getGridMetrics(dimensions: readonly number[], scalePercent: number, unit: ModelUnit = "mm"): GridMetrics {
  const scale = Number.isFinite(scalePercent) && scalePercent > 0 ? scalePercent / 100 : 1;
  const [x = 0, y = 0, z = 0] = dimensions;
  const extent = Math.max(x, y, z, 0.001) * scale;
  const unitToMm = MODEL_UNIT_TO_MM[unit];
  const rawStep = extent * unitToMm / 6;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / power;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const stepMm = nice * power;
  const step = stepMm / unitToMm;
  return {
    step,
    stepMm,
    unitToMm,
    size: step * 12,
    divisions: 12,
    floorY: -y * scale / 2 - Math.max(y * scale * 0.03, step * 0.1)
  };
}

export function formatGridValue(value: number): string {
  return Number(value.toPrecision(5)).toLocaleString("ru-RU", { maximumFractionDigits: 5 });
}
