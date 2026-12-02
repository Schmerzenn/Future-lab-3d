import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handlePrintMarginRetryRequest } from "./printmargin.retry-route";
import {
  getPendingStaleBefore,
  getRetryableCrmSyncWhere,
  isPrintMarginRetryRequestAuthorized,
  retryPrintMarginSync,
  type PrintMarginRetryDependencies
} from "./printmargin.retry";

const now = new Date("2026-06-02T12:00:00.000Z");
const stalePendingUpdatedAt = new Date("2026-06-02T11:30:00.000Z");

function createNoopRetryDependencies(
  overrides: Partial<PrintMarginRetryDependencies> = {}
): PrintMarginRetryDependencies {
  return {
    async findRetryableCustomRequests() {
      return [];
    },
    async findRetryableOrders() {
      return [];
    },
    log() {},
    async syncCustomRequest(requestId) {
      return {
        crmExternalId: `pm-custom-${requestId}`,
        crmSyncError: null,
        crmSyncStatus: "SYNCED",
        id: requestId
      };
    },
    async syncOrder(orderId) {
      return {
        crmExternalId: `pm-order-${orderId}`,
        crmSyncError: null,
        crmSyncStatus: "SYNCED",
        id: orderId
      };
    },
    ...overrides
  };
}

describe("PrintMargin retry", () => {
  it("builds retryable filters for failed and stale pending records", () => {
    const staleBefore = getPendingStaleBefore(now);

    assert.equal(staleBefore.toISOString(), "2026-06-02T11:45:00.000Z");
    assert.deepEqual(getRetryableCrmSyncWhere(staleBefore), {
      OR: [
        {
          crmSyncStatus: "FAILED"
        },
        {
          crmSyncStatus: "PENDING",
          updatedAt: {
            lte: staleBefore
          }
        }
      ]
    });
  });

  it("retries failed orders and failed custom requests", async () => {
    const syncedOrderIds: string[] = [];
    const syncedCustomRequestIds: string[] = [];
    const dependencies = createNoopRetryDependencies({
      async findRetryableCustomRequests({ limit, staleBefore }) {
        assert.equal(limit, 2);
        assert.equal(staleBefore.toISOString(), "2026-06-02T11:45:00.000Z");

        return [
          {
            crmSyncStatus: "FAILED",
            id: "custom-request-1",
            updatedAt: stalePendingUpdatedAt
          }
        ];
      },
      async findRetryableOrders({ limit, staleBefore }) {
        assert.equal(limit, 2);
        assert.equal(staleBefore.toISOString(), "2026-06-02T11:45:00.000Z");

        return [
          {
            crmSyncStatus: "FAILED",
            id: "order-1",
            updatedAt: stalePendingUpdatedAt
          },
          {
            crmSyncStatus: "PENDING",
            id: "order-2",
            updatedAt: stalePendingUpdatedAt
          }
        ];
      },
      async syncCustomRequest(requestId) {
        syncedCustomRequestIds.push(requestId);

        return {
          crmExternalId: "pm-custom-1",
          crmSyncError: null,
          crmSyncStatus: "SYNCED",
          id: requestId
        };
      },
      async syncOrder(orderId) {
        syncedOrderIds.push(orderId);

        return {
          crmExternalId: `pm-${orderId}`,
          crmSyncError: null,
          crmSyncStatus: "SYNCED",
          id: orderId
        };
      }
    });

    const retry = await retryPrintMarginSync(
      {
        limitPerEntity: 2,
        now
      },
      dependencies
    );

    assert.deepEqual(syncedOrderIds, ["order-1", "order-2"]);
    assert.deepEqual(syncedCustomRequestIds, ["custom-request-1"]);
    assert.equal(retry.orders.found, 2);
    assert.equal(retry.orders.retried, 2);
    assert.equal(retry.orders.failed, 0);
    assert.equal(retry.customRequests.found, 1);
    assert.equal(retry.customRequests.retried, 1);
    assert.equal(retry.customRequests.failed, 0);
  });

  it("reports failed retry attempts without stopping the whole run", async () => {
    const dependencies = createNoopRetryDependencies({
      async findRetryableOrders() {
        return [
          {
            crmSyncStatus: "FAILED",
            id: "order-failed",
            updatedAt: stalePendingUpdatedAt
          }
        ];
      },
      async syncOrder() {
        throw new Error("PrintMargin is unavailable");
      }
    });

    const retry = await retryPrintMarginSync(
      {
        now
      },
      dependencies
    );

    assert.equal(retry.orders.failed, 1);
    assert.equal(retry.orders.results[0]?.ok, false);
    assert.match(retry.orders.results[0]?.error ?? "", /PrintMargin is unavailable/);
  });

  it("checks internal API authorization by CRON_SECRET", async () => {
    assert.equal(
      isPrintMarginRetryRequestAuthorized(null, { CRON_SECRET: "secret" }),
      false
    );
    assert.equal(
      isPrintMarginRetryRequestAuthorized("Bearer wrong", {
        CRON_SECRET: "secret"
      }),
      false
    );
    assert.equal(
      isPrintMarginRetryRequestAuthorized("Bearer secret", {
        CRON_SECRET: "secret"
      }),
      true
    );
  });

  it("rejects the retry endpoint without secret and runs with a valid secret", async () => {
    const dependencies = createNoopRetryDependencies();
    const unauthorizedResponse = await handlePrintMarginRetryRequest(
      new Request("http://localhost/api/internal/printmargin/retry", {
        method: "POST"
      }),
      {
        dependencies,
        env: {
          CRON_SECRET: "secret"
        }
      }
    );

    assert.equal(unauthorizedResponse.status, 401);

    const authorizedResponse = await handlePrintMarginRetryRequest(
      new Request("http://localhost/api/internal/printmargin/retry", {
        headers: {
          Authorization: "Bearer secret"
        },
        method: "POST"
      }),
      {
        dependencies,
        env: {
          CRON_SECRET: "secret"
        },
        retryOptions: {
          now
        }
      }
    );
    const body = (await authorizedResponse.json()) as {
      retry: {
        checkedAt: string;
        customRequests: {
          found: number;
        };
        orders: {
          found: number;
        };
      };
    };

    assert.equal(authorizedResponse.status, 200);
    assert.equal(body.retry.checkedAt, now.toISOString());
    assert.equal(body.retry.orders.found, 0);
    assert.equal(body.retry.customRequests.found, 0);
  });
});
