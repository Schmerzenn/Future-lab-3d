import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateCheckoutDelivery } from "./order.constants";

describe("checkout delivery calculation", () => {
  it("adds delivery for paid courier order below free threshold", () => {
    assert.equal(calculateCheckoutDelivery(2400, "COURIER"), 350);
  });

  it("does not add delivery for pickup", () => {
    assert.equal(calculateCheckoutDelivery(2400, "PICKUP"), 0);
  });

  it("does not add delivery for empty or free-delivery order", () => {
    assert.equal(calculateCheckoutDelivery(0, "COURIER"), 0);
    assert.equal(calculateCheckoutDelivery(5000, "TRANSPORT_COMPANY"), 0);
  });
});
