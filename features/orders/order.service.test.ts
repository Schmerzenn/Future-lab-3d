import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Prisma } from "@prisma/client";
import { createOrder, type CreateOrderDependencies } from "./order.service";
import { createOrderInput, TEST_PRODUCT_ID } from "@/tests/fixtures";

describe("createOrder service smoke", () => {
  it("creates an order, calculates totals and triggers CRM sync", async () => {
    let createArgs: Prisma.OrderCreateArgs | null = null;
    const crmSyncState = new Map<
      string,
      { crmExternalId: string | null; crmSyncStatus: string }
    >();
    const syncedOrderIds: string[] = [];
    const dependencies: CreateOrderDependencies = {
      async findProducts() {
        return [
          {
            colorOptions: ["White"],
            id: TEST_PRODUCT_ID,
            isPublished: true,
            materialOptions: ["PLA"],
            price: 1200,
            sizeOptions: ["M"],
            slug: "test-product",
            title: "Test product"
          } as never
        ];
      },
      async createOrderRecord(args) {
        createArgs = args;

        return {
          createdAt: new Date("2026-05-07T10:00:00.000Z"),
          id: "order-1",
          items: [
            {
              quantity: 2
            }
          ],
          orderNumber: "SP-20260507-ABCDEF12",
          status: "NEW",
          total: args.data.total
        } as never;
      },
      async syncOrderWithPrintMargin(orderId) {
        syncedOrderIds.push(orderId);
        crmSyncState.set(orderId, {
          crmExternalId: "pm-order-1",
          crmSyncStatus: "SYNCED"
        });
      }
    };

    const order = await createOrder(createOrderInput(), dependencies, "authenticated-user-id");

    assert.equal(order.orderNumber, "SP-20260507-ABCDEF12");
    assert.equal(order.itemCount, 2);
    assert.equal(order.total, 2750);
    assert.deepEqual(syncedOrderIds, ["order-1"]);
    assert.deepEqual(crmSyncState.get("order-1"), {
      crmExternalId: "pm-order-1",
      crmSyncStatus: "SYNCED"
    });
    const args = createArgs as Prisma.OrderCreateArgs | null;

    assert.ok(args);
    assert.equal(args.data.subtotal, 2400);
    assert.equal(args.data.deliveryPrice, 350);
    assert.equal(args.data.total, 2750);
    assert.equal(args.data.userId, "authenticated-user-id");
    assert.equal(args.data.paymentStatus, "PENDING");
    assert.equal(args.data.deliveryAddress, "Test city, Test street 1");
    assert.deepEqual(args.data.items?.create, [
      {
        color: "White",
        customOptions: {
          color: "White",
          material: "PLA",
          size: "M"
        },
        material: "PLA",
        priceSnapshot: 1200,
        productId: TEST_PRODUCT_ID,
        quantity: 2,
        size: "M",
        slugSnapshot: "test-product",
        titleSnapshot: "Test product"
      }
    ]);
  });

  it("keeps order creation successful when CRM sync is unavailable", async () => {
    let markedFailure:
      | { error: unknown; orderId: string; status: "FAILED" }
      | null = null;
    const dependencies: CreateOrderDependencies = {
      async findProducts() {
        return [
          {
            colorOptions: ["White"],
            id: TEST_PRODUCT_ID,
            isPublished: true,
            materialOptions: ["PLA"],
            price: 1200,
            sizeOptions: ["M"],
            slug: "test-product",
            title: "Test product"
          } as never
        ];
      },
      async createOrderRecord(args) {
        return {
          createdAt: new Date("2026-05-07T10:00:00.000Z"),
          id: "order-2",
          items: [
            {
              quantity: 2
            }
          ],
          orderNumber: "SP-20260507-ABCDEF13",
          status: "NEW",
          total: args.data.total
        } as never;
      },
      async markOrderPrintMarginSyncFailure(orderId, error) {
        markedFailure = {
          error,
          orderId,
          status: "FAILED"
        };
      },
      async syncOrderWithPrintMargin() {
        throw new Error("PrintMargin is unavailable");
      }
    };

    const order = await createOrder(createOrderInput(), dependencies);

    assert.equal(order.orderNumber, "SP-20260507-ABCDEF13");
    assert.equal(order.total, 2750);
    assert.equal("crmSyncError" in order, false);
    const failure = markedFailure as {
      error: unknown;
      orderId: string;
      status: "FAILED";
    } | null;
    assert.equal(failure?.orderId, "order-2");
    assert.equal(failure?.status, "FAILED");
    assert.match(
      failure?.error instanceof Error ? failure.error.message : "",
      /PrintMargin is unavailable/
    );
  });
});
