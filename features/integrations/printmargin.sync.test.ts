import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  syncCustomRequestWithPrintMargin,
  syncOrderWithPrintMargin,
  type PrintMarginSyncDependencies
} from "./printmargin.sync";
import type {
  PrintMarginCustomRequestRecord,
  PrintMarginOrderRecord
} from "./printmargin.mapper";
import type { PrintMarginSendResult } from "./printmargin.types";

type OrderSyncState = Parameters<
  PrintMarginSyncDependencies["updateOrderSyncState"]
>[1];
type CustomRequestSyncState = Parameters<
  PrintMarginSyncDependencies["updateCustomRequestSyncState"]
>[1];

const orderRecord = {
  comment: "Client comment",
  createdAt: new Date("2026-05-07T10:00:00.000Z"),
  customerEmail: "client@example.com",
  customerName: "Test Client",
  customerPhone: "+79000000000",
  deliveryAddress: "Test city, Test street 1",
  deliveryMethod: "COURIER",
  deliveryPrice: 350,
  id: "order-1",
  items: [
    {
      color: "Белый",
      customOptions: {
        color: "Белый",
        material: "PLA",
        size: "140 мм"
      },
      material: "PLA",
      priceSnapshot: 1490,
      productId: "product-1",
      quantity: 1,
      size: "140 мм",
      slugSnapshot: "geometricheskaya-baza-helix",
      titleSnapshot: "Геометрическая база Helix"
    }
  ],
  orderNumber: "SP-20260507-ABCDEF12",
  paymentMethod: "AGREEMENT_AFTER_REVIEW",
  paymentStatus: "PENDING",
  status: "NEW",
  subtotal: 1490,
  total: 1840,
  updatedAt: new Date("2026-05-07T10:05:00.000Z")
} as unknown as PrintMarginOrderRecord;

const customRequestRecord = {
  color: "Белый",
  comment: "Нужен корпус для прототипа.",
  createdAt: new Date("2026-05-07T11:00:00.000Z"),
  customerEmail: "client@example.com",
  customerName: "Test Client",
  customerPhone: "+79000000000",
  estimatedPrice: null,
  fileName: "model.stl",
  fileUrl: "https://storage.example.com/models/model.stl",
  id: "custom-request-1",
  linkedOrder: null,
  material: "PLA",
  quantity: 1,
  status: "NEW",
  updatedAt: new Date("2026-05-07T11:05:00.000Z")
} as unknown as PrintMarginCustomRequestRecord;

function createDependencies(
  overrides: Partial<PrintMarginSyncDependencies> = {}
): PrintMarginSyncDependencies {
  return {
    async findCustomRequestForSync() {
      return customRequestRecord;
    },
    async findOrderForSync() {
      return orderRecord;
    },
    async sendCustomRequestPayload() {
      return {
        crmExternalId: "pm-custom-1",
        crmSyncStatus: "SYNCED",
        mode: "live",
        ok: true,
        response: {
          externalId: "pm-custom-1"
        }
      };
    },
    async sendOrderPayload() {
      return {
        crmExternalId: "pm-order-1",
        crmSyncStatus: "SYNCED",
        mode: "live",
        ok: true,
        response: {
          externalId: "pm-order-1"
        }
      };
    },
    async updateCustomRequestSyncState(requestId, data) {
      return {
        ...data,
        id: requestId
      };
    },
    async updateOrderSyncState(orderId, data) {
      return {
        ...data,
        id: orderId
      };
    },
    ...overrides
  };
}

describe("PrintMargin sync flow", () => {
  it("syncs order successfully and stores external id", async () => {
    const updates: OrderSyncState[] = [];
    const dependencies = createDependencies({
      async sendOrderPayload(payload) {
        assert.equal(payload.entityType, "order");
        assert.equal(payload.id, "order-1");
        assert.equal(payload.orderNumber, "SP-20260507-ABCDEF12");

        return {
          crmExternalId: "pm-order-1",
          crmSyncStatus: "SYNCED",
          mode: "live",
          ok: true,
          response: {
            externalId: "pm-order-1"
          }
        };
      },
      async updateOrderSyncState(orderId, data) {
        updates.push(data);

        return {
          ...data,
          id: orderId
        };
      }
    });

    const result = await syncOrderWithPrintMargin("order-1", dependencies);

    assert.deepEqual(updates, [
      {
        crmExternalId: null,
        crmSyncError: null,
        crmSyncStatus: "PENDING"
      },
      {
        crmExternalId: "pm-order-1",
        crmSyncError: null,
        crmSyncStatus: "SYNCED"
      }
    ]);
    assert.deepEqual(result, {
      crmExternalId: "pm-order-1",
      crmSyncError: null,
      crmSyncStatus: "SYNCED",
      id: "order-1"
    });
  });

  it("marks order sync as failed when PrintMargin returns an error", async () => {
    const updates: OrderSyncState[] = [];
    const failedResult: PrintMarginSendResult = {
      crmExternalId: null,
      crmSyncStatus: "FAILED",
      error: "PrintMargin request failed with HTTP 500.",
      mode: "live",
      ok: false
    };
    const dependencies = createDependencies({
      async sendOrderPayload() {
        return failedResult;
      },
      async updateOrderSyncState(orderId, data) {
        updates.push(data);

        return {
          ...data,
          id: orderId
        };
      }
    });

    const result = await syncOrderWithPrintMargin("order-1", dependencies);

    assert.equal(updates[0]?.crmSyncStatus, "PENDING");
    assert.deepEqual(updates[1], {
      crmExternalId: null,
      crmSyncError: "PrintMargin request failed with HTTP 500.",
      crmSyncStatus: "FAILED"
    });
    assert.equal(result.crmSyncStatus, "FAILED");
    assert.equal(result.crmSyncError, "PrintMargin request failed with HTTP 500.");
  });

  it("syncs custom request successfully and stores external id", async () => {
    const updates: CustomRequestSyncState[] = [];
    const dependencies = createDependencies({
      async sendCustomRequestPayload(payload) {
        assert.equal(payload.entityType, "custom_request");
        assert.equal(payload.id, "custom-request-1");
        assert.equal(
          payload.file.url,
          "https://storage.example.com/models/model.stl"
        );

        return {
          crmExternalId: "pm-custom-1",
          crmSyncStatus: "SYNCED",
          mode: "live",
          ok: true,
          response: {
            externalId: "pm-custom-1"
          }
        };
      },
      async updateCustomRequestSyncState(requestId, data) {
        updates.push(data);

        return {
          ...data,
          id: requestId
        };
      }
    });

    const result = await syncCustomRequestWithPrintMargin(
      "custom-request-1",
      dependencies
    );

    assert.deepEqual(updates, [
      {
        crmExternalId: null,
        crmSyncError: null,
        crmSyncStatus: "PENDING"
      },
      {
        crmExternalId: "pm-custom-1",
        crmSyncError: null,
        crmSyncStatus: "SYNCED"
      }
    ]);
    assert.deepEqual(result, {
      crmExternalId: "pm-custom-1",
      crmSyncError: null,
      crmSyncStatus: "SYNCED",
      id: "custom-request-1"
    });
  });

  it("marks custom request sync as failed when PrintMargin returns an error", async () => {
    const updates: CustomRequestSyncState[] = [];
    const dependencies = createDependencies({
      async sendCustomRequestPayload() {
        return {
          crmExternalId: null,
          crmSyncStatus: "FAILED",
          error: "PrintMargin request failed with HTTP 502.",
          mode: "live",
          ok: false
        };
      },
      async updateCustomRequestSyncState(requestId, data) {
        updates.push(data);

        return {
          ...data,
          id: requestId
        };
      }
    });

    const result = await syncCustomRequestWithPrintMargin(
      "custom-request-1",
      dependencies
    );

    assert.equal(updates[0]?.crmSyncStatus, "PENDING");
    assert.deepEqual(updates[1], {
      crmExternalId: null,
      crmSyncError: "PrintMargin request failed with HTTP 502.",
      crmSyncStatus: "FAILED"
    });
    assert.equal(result.crmSyncStatus, "FAILED");
    assert.equal(result.crmSyncError, "PrintMargin request failed with HTTP 502.");
  });
});
