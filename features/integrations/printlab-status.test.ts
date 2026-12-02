import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CustomRequestStatus, OrderStatus } from "@prisma/client";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import {
  applyPrintLabCustomRequestStatusWebhook,
  applyPrintLabOrderStatusWebhook,
  applyPrintLabStatusWebhook,
  isPrintLabStatusWebhookAuthorized,
  mapPrintLabOrderStatusToCustomRequestStatus,
  mapPrintLabOrderStatusToShopStatus,
  parsePrintLabOrderStatusWebhookPayload,
  type PrintLabCustomRequestStatusDependencies,
  type PrintLabOrderStatusDependencies
} from "./printlab-status";

const orderRecord = {
  crmExternalId: "pm-order-24",
  id: "shop-order-id",
  orderNumber: "SP-20260524-3BE768F1",
  status: "NEW" as OrderStatus
};

const customRequestRecord = {
  crmExternalId: "pm-order-25",
  id: "custom-request-id",
  status: "NEW" as CustomRequestStatus
};

function createDependencies(
  overrides: Partial<PrintLabOrderStatusDependencies> = {}
): PrintLabOrderStatusDependencies {
  return {
    async findOrderByPrintLabIdentifiers() {
      return orderRecord;
    },
    async updateOrderStatus(orderId, status) {
      return {
        ...orderRecord,
        id: orderId,
        status
      };
    },
    ...overrides
  };
}

function createCustomRequestDependencies(
  overrides: Partial<PrintLabCustomRequestStatusDependencies> = {}
): PrintLabCustomRequestStatusDependencies {
  return {
    async findCustomRequestByPrintLabIdentifiers() {
      return customRequestRecord;
    },
    async updateCustomRequestStatus(customRequestId, status) {
      return {
        ...customRequestRecord,
        id: customRequestId,
        status
      };
    },
    ...overrides
  };
}

describe("PrintLab status webhook", () => {
  it("maps PrintLab order statuses to shop order statuses", () => {
    assert.equal(mapPrintLabOrderStatusToShopStatus("new"), "NEW");
    assert.equal(mapPrintLabOrderStatusToShopStatus("processing"), "CONFIRMED");
    assert.equal(mapPrintLabOrderStatusToShopStatus("queue"), "IN_PRODUCTION");
    assert.equal(mapPrintLabOrderStatusToShopStatus("printing"), "IN_PRODUCTION");
    assert.equal(
      mapPrintLabOrderStatusToShopStatus("post_processing"),
      "IN_PRODUCTION"
    );
    assert.equal(mapPrintLabOrderStatusToShopStatus("done"), "READY");
    assert.equal(mapPrintLabOrderStatusToShopStatus("issued"), "COMPLETED");
    assert.equal(mapPrintLabOrderStatusToShopStatus("cancelled"), "CANCELLED");
  });

  it("maps PrintLab order statuses to custom request statuses", () => {
    assert.equal(mapPrintLabOrderStatusToCustomRequestStatus("new"), "NEW");
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("processing"),
      "REVIEWING"
    );
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("queue"),
      "IN_PRODUCTION"
    );
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("printing"),
      "IN_PRODUCTION"
    );
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("post_processing"),
      "IN_PRODUCTION"
    );
    assert.equal(mapPrintLabOrderStatusToCustomRequestStatus("done"), "COMPLETED");
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("issued"),
      "COMPLETED"
    );
    assert.equal(
      mapPrintLabOrderStatusToCustomRequestStatus("cancelled"),
      "CANCELLED"
    );
  });

  it("parses order status webhook payload with external id aliases", () => {
    assert.deepEqual(
      parsePrintLabOrderStatusWebhookPayload({
        externalId: "pm-order-24",
        sourceSystem: "schmerzenn-print-shop",
        status: "PRINTING"
      }),
      {
        entityType: "order",
        orderNumber: null,
        printlabOrderId: "pm-order-24",
        sourceSystem: "schmerzenn-print-shop",
        status: "printing"
      }
    );
  });

  it("parses custom request status webhook payload", () => {
    assert.deepEqual(
      parsePrintLabOrderStatusWebhookPayload({
        customRequestId: "custom-request-id",
        entityType: "custom_request",
        printlabOrderId: "pm-order-25",
        sourceSystem: "schmerzenn-print-shop",
        status: "DONE"
      }),
      {
        customRequestId: "custom-request-id",
        entityType: "custom_request",
        printlabOrderId: "pm-order-25",
        sourceSystem: "schmerzenn-print-shop",
        status: "done"
      }
    );
  });

  it("rejects webhook payload without order identifiers", () => {
    assert.throws(
      () =>
        parsePrintLabOrderStatusWebhookPayload({
          status: "printing"
        }),
      BadRequestError
    );
  });

  it("checks bearer token authorization", () => {
    assert.equal(
      isPrintLabStatusWebhookAuthorized("Bearer status-secret", {
        PRINTLAB_STATUS_WEBHOOK_TOKEN: "status-secret"
      }),
      true
    );
    assert.equal(
      isPrintLabStatusWebhookAuthorized("Bearer wrong", {
        PRINTLAB_STATUS_WEBHOOK_TOKEN: "status-secret"
      }),
      false
    );
    assert.equal(
      isPrintLabStatusWebhookAuthorized(null, {
        PRINTLAB_STATUS_WEBHOOK_TOKEN: "status-secret"
      }),
      false
    );
  });

  it("updates shop order status from PrintLab status", async () => {
    let updateArgs: { orderId: string; status: OrderStatus } | null = null;
    const result = await applyPrintLabOrderStatusWebhook(
      {
        orderNumber: "SP-20260524-3BE768F1",
        printlabOrderId: null,
        sourceSystem: "schmerzenn-print-shop",
        status: "printing"
      },
      createDependencies({
        async updateOrderStatus(orderId, status) {
          updateArgs = { orderId, status };

          return {
            ...orderRecord,
            status
          };
        }
      })
    );

    assert.deepEqual(updateArgs, {
      orderId: "shop-order-id",
      status: "IN_PRODUCTION"
    });
    assert.equal(result.previousStatus, "NEW");
    assert.equal(result.status, "IN_PRODUCTION");
    assert.equal(result.updated, true);
  });

  it("updates custom request status from PrintLab status", async () => {
    let updateArgs:
      | { customRequestId: string; status: CustomRequestStatus }
      | null = null;
    const result = await applyPrintLabCustomRequestStatusWebhook(
      {
        customRequestId: "custom-request-id",
        entityType: "custom_request",
        printlabOrderId: "pm-order-25",
        sourceSystem: "schmerzenn-print-shop",
        status: "printing"
      },
      createCustomRequestDependencies({
        async updateCustomRequestStatus(customRequestId, status) {
          updateArgs = { customRequestId, status };

          return {
            ...customRequestRecord,
            status
          };
        }
      })
    );

    assert.deepEqual(updateArgs, {
      customRequestId: "custom-request-id",
      status: "IN_PRODUCTION"
    });
    assert.equal(result.previousStatus, "NEW");
    assert.equal(result.status, "IN_PRODUCTION");
    assert.equal(result.updated, true);
  });

  it("dispatches custom request status webhook by entity type", async () => {
    const result = await applyPrintLabStatusWebhook(
      {
        customRequestId: "custom-request-id",
        entityType: "custom_request",
        printlabOrderId: "pm-order-25",
        sourceSystem: "schmerzenn-print-shop",
        status: "issued"
      },
      {
        ...createDependencies(),
        ...createCustomRequestDependencies()
      }
    );

    assert.equal(result.entityType, "custom_request");
    if (result.entityType !== "custom_request") {
      assert.fail("Expected custom request status webhook result.");
    }
    assert.equal(result.customRequest.status, "COMPLETED");
  });

  it("keeps status unchanged when shop already has mapped status", async () => {
    let updateCalled = false;
    const result = await applyPrintLabOrderStatusWebhook(
      {
        orderNumber: "SP-20260524-3BE768F1",
        printlabOrderId: "pm-order-24",
        sourceSystem: "schmerzenn-print-shop",
        status: "queue"
      },
      createDependencies({
        async findOrderByPrintLabIdentifiers() {
          return {
            ...orderRecord,
            status: "IN_PRODUCTION"
          };
        },
        async updateOrderStatus() {
          updateCalled = true;
          throw new Error("Status update must not be called.");
        }
      })
    );

    assert.equal(updateCalled, false);
    assert.equal(result.status, "IN_PRODUCTION");
    assert.equal(result.updated, false);
  });

  it("reports missing shop order for status webhook", async () => {
    await assert.rejects(
      () =>
        applyPrintLabOrderStatusWebhook(
          {
            orderNumber: "SP-404",
            printlabOrderId: null,
            sourceSystem: "schmerzenn-print-shop",
            status: "done"
          },
          createDependencies({
            async findOrderByPrintLabIdentifiers() {
              return null;
            }
          })
        ),
      NotFoundError
    );
  });
});
