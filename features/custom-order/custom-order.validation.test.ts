import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCreateCustomOrderFormData } from "./custom-order.validation";

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const fields = {
    color: "Белый",
    customerEmail: "client@example.com",
    customerName: "Test Client",
    customerPhone: "+79000000000",
    fileUrl: "https://example.test/model.obj",
    infillPercent: "50",
    material: "PLA",
    preliminaryEstimateRub: "999999999",
    quantity: "2",
    scalePercent: "150",
    ...overrides
  };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("custom order server validation", () => {
  it("parses 50% infill and 150% scale without trusting browser price", () => {
    const parsed = parseCreateCustomOrderFormData(form());
    assert.equal(parsed.input.infillPercent, 50);
    assert.equal(parsed.input.scalePercent, 150);
    assert.equal(parsed.input.quantity, 2);
    assert.equal(parsed.input.modelUnit, "mm");
    assert.equal("preliminaryEstimateRub" in parsed.input, false);
  });

  it("uses compatible defaults for requests from older forms", () => {
    const data = form();
    data.delete("infillPercent");
    data.delete("scalePercent");
    const parsed = parseCreateCustomOrderFormData(data);
    assert.equal(parsed.input.infillPercent, 20);
    assert.equal(parsed.input.scalePercent, 100);
  });

  it("rejects unsupported and nonintegral settings", () => {
    for (const [key, value] of [
      ["infillPercent", "30"], ["infillPercent", "50.5"],
      ["scalePercent", "49"], ["scalePercent", "151.5"],
      ["quantity", "0"], ["quantity", "1.2"],
      ["material", "WOOD"], ["color", "Neon"], ["modelUnit", "metres"]
    ]) {
      assert.throws(() => parseCreateCustomOrderFormData(form({ [key]: value })));
    }
  });

  it("rejects a named empty file even when an external link is also supplied", () => {
    const data = form();
    data.set("modelFile", new File([], "empty.stl"));
    assert.throws(() => parseCreateCustomOrderFormData(data), /empty/);
  });
});
