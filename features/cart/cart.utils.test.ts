import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addItemToCart,
  buildCartItemId,
  buildCartState,
  calculateCartTotals,
  updateCartItemQuantity
} from "./cart.utils";
import { createCartInput } from "@/tests/fixtures";

describe("cart utils", () => {
  it("builds stable item id from product and normalized options", () => {
    const id = buildCartItemId("product-1", {
      color: " White ",
      material: "PLA",
      size: " M "
    });

    assert.equal(id, "product-1__pla__white__m");
  });

  it("merges the same product options and keeps different options separate", () => {
    const firstItem = createCartInput({ quantity: 1 });
    const sameItem = createCartInput({ quantity: 2 });
    const differentColor = createCartInput({
      options: {
        color: "Black",
        material: "PLA",
        size: "M"
      },
      quantity: 1
    });

    const withMergedItem = addItemToCart(addItemToCart([], firstItem), sameItem);
    const withDifferentItem = addItemToCart(withMergedItem, differentColor);

    assert.equal(withMergedItem.length, 1);
    assert.equal(withMergedItem[0]?.quantity, 3);
    assert.equal(withDifferentItem.length, 2);
  });

  it("calculates subtotal, delivery, total and quantity", () => {
    const items = [
      createCartInput({ price: 1200, quantity: 2 }),
      createCartInput({
        options: {
          color: "Black",
          material: "PETG",
          size: "L"
        },
        price: 800,
        quantity: 1
      })
    ].map((item) => addItemToCart([], item)[0]!);

    assert.deepEqual(calculateCartTotals(items), {
      deliveryEstimate: 350,
      subtotal: 3200,
      total: 3550,
      totalQuantity: 3
    });
  });

  it("removes delivery estimate for empty and free-delivery carts", () => {
    assert.equal(buildCartState().deliveryEstimate, 0);

    const [item] = addItemToCart([], createCartInput({ price: 5000 }));

    assert.equal(calculateCartTotals([item!]).deliveryEstimate, 0);
  });

  it("removes item when quantity is below one", () => {
    const [item] = addItemToCart([], createCartInput());
    const updatedItems = updateCartItemQuantity([item!], item!.id, 0);

    assert.deepEqual(updatedItems, []);
  });
});
