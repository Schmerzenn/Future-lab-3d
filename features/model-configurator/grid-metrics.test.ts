import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatGridValue, getGridMetrics } from "./grid-metrics";

describe("dimension grid", () => {
  it("uses readable round steps and scales with the model", () => {
    const original = getGridMetrics([90, 40, 30], 100);
    const scaled = getGridMetrics([90, 40, 30], 200);
    assert.equal(original.step, 20);
    assert.equal(scaled.step, 50);
    assert.equal(original.size, original.step * original.divisions);
    assert.ok(scaled.floorY < original.floorY);
    assert.equal(formatGridValue(original.step * 3), "60");
  });

  it("keeps finite divisions for small or flat models", () => {
    for (const dimensions of [[0, 0, 0], [0.00001, 0, 0], [1, 0, 1]]) {
      const grid = getGridMetrics(dimensions, 50);
      assert.ok(Number.isFinite(grid.step) && grid.step > 0);
      assert.equal(grid.divisions, 12);
    }
  });
  it("expresses centimeter and inch source coordinates as millimeter grid marks", () => {
    const cm = getGridMetrics([10, 5, 3], 100, "cm");
    const inches = getGridMetrics([10, 5, 3], 100, "in");
    assert.equal(cm.step * 10, cm.stepMm);
    assert.equal(inches.step * 25.4, inches.stepMm);
    assert.ok(inches.stepMm >= cm.stepMm);
  });
});
