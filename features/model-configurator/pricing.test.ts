import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PRICING_CONFIG } from "./pricing.config";
import { calculatePrice, measureGeometry } from "./pricing";
import type { PrintSettings } from "./print-settings.types";

const settings: PrintSettings = {
  material: "PLA",
  color: "Белый",
  infillPercent: 20,
  scalePercent: 100,
  quantity: 1
};
const geometry = { triangleCount: 100, normalizedSurfaceArea: 2 };

describe("demonstration print estimate", () => {
  it("uses material rates from configuration", () => {
    const pla = calculatePrice(settings, geometry);
    const petg = calculatePrice({ ...settings, material: "PETG" }, geometry);
    const abs = calculatePrice({ ...settings, material: "ABS" }, geometry);
    assert.ok(pla.unitRub < petg.unitRub && petg.unitRub < abs.unitRub);
    assert.equal(pla.unitRub, Math.round(PRICING_CONFIG.materialBaseRub.PLA *
      (1 + Math.log2(101) / 16) * (1 + 2 * 0.06) * (0.65 + 0.2 * 0.7)));
  });

  it("multiplies rounded unit price by quantity and adds preparation only once", () => {
    const one = calculatePrice(settings, geometry);
    const seven = calculatePrice({ ...settings, quantity: 7 }, geometry);
    assert.equal(seven.itemsRub, one.unitRub * 7);
    assert.equal(seven.totalRub, seven.itemsRub + PRICING_CONFIG.preparationRub);
    assert.equal(seven.totalRub - one.totalRub, one.unitRub * 6);
  });

  it("applies a cubic scale proxy and changes with infill and geometry", () => {
    const half = calculatePrice({ ...settings, scalePercent: 50 }, geometry);
    const full = calculatePrice(settings, geometry);
    const double = calculatePrice({ ...settings, scalePercent: 200 }, geometry);
    assert.ok(half.unitRub < full.unitRub && full.unitRub < double.unitRub);
    assert.ok(calculatePrice({ ...settings, infillPercent: 100 }, geometry).unitRub > full.unitRub);
    assert.ok(calculatePrice(settings, { ...geometry, triangleCount: 1000 }).unitRub > full.unitRub);
    assert.ok(calculatePrice(settings, { ...geometry, normalizedSurfaceArea: 5 }).unitRub > full.unitRub);
  });

  it("derives dimensionless surface area from triangles", () => {
    const positions = new Float32Array([0, 0, 0, 2, 0, 0, 0, 3, 0]);
    assert.deepEqual(measureGeometry({ positions, dimensions: [2, 3, 0], triangleCount: 1 }), {
      triangleCount: 1,
      normalizedSurfaceArea: 1 / 3,
      maxDimensionUnits: 3
    });
  });

  it("rejects invalid settings and geometry, including nonfinite inputs", () => {
    for (const invalid of [
      { ...settings, material: "OTHER" },
      { ...settings, color: "OTHER" },
      { ...settings, infillPercent: 17 },
      { ...settings, scalePercent: 49 },
      { ...settings, scalePercent: Infinity },
      { ...settings, quantity: 0 },
      { ...settings, quantity: 1.5 },
      { ...settings, quantity: 100 }
    ]) {
      assert.throws(() => calculatePrice(invalid as PrintSettings, geometry), RangeError);
    }
    assert.throws(() => calculatePrice(settings, { ...geometry, normalizedSurfaceArea: NaN }), RangeError);
    assert.throws(() => calculatePrice(settings, { ...geometry, triangleCount: -1 }), RangeError);
  });

  it("rounds each item to whole rubles before multiplication and never returns invalid sums", () => {
    const estimate = calculatePrice({ ...settings, quantity: 3 }, { triangleCount: 1, normalizedSurfaceArea: 0 });
    assert.deepEqual(estimate, { unitRub: 201, itemsRub: 603, preparationRub: 350, totalRub: 953 });
    for (const value of Object.values(estimate)) assert.ok(Number.isSafeInteger(value) && value >= 0);
    const extreme = calculatePrice({ ...settings, material: "ABS", infillPercent: 100, scalePercent: 200, quantity: 99 }, { triangleCount: 750_000, normalizedSurfaceArea: 1_000_000 });
    for (const value of Object.values(extreme)) assert.ok(Number.isSafeInteger(value) && value >= 0);
  });
  it("converts source units into physical size for the estimate", () => {
    const measured = { ...geometry, maxDimensionUnits: 10 };
    const mm = calculatePrice({ ...settings, modelUnit: "mm" }, measured);
    const cm = calculatePrice({ ...settings, modelUnit: "cm" }, measured);
    const inches = calculatePrice({ ...settings, modelUnit: "in" }, measured);
    assert.ok(mm.unitRub < cm.unitRub && cm.unitRub < inches.unitRub);
  });
});
