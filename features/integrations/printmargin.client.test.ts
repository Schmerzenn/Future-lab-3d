import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sendPrintMarginCustomRequest, sendPrintMarginOrder } from "./printmargin.client";
import type {
  PrintMarginCustomRequestPayload,
  PrintMarginOrderPayload
} from "./printmargin.types";

const baseOrderPayload: PrintMarginOrderPayload = {
  contractVersion: "1.0",
  createdAt: "2026-05-24T10:00:00.000Z",
  customer: {
    email: "client@example.com",
    name: "Test Client",
    phone: "+7 900 000-00-00"
  },
  delivery: {
    address: "Test address",
    method: "COURIER",
    price: {
      amount: 350,
      currency: "RUB"
    }
  },
  entityType: "order",
  id: "order-1",
  items: [
    {
      color: "Белый",
      customOptions: {},
      lineTotal: {
        amount: 1490,
        currency: "RUB"
      },
      material: "PLA",
      price: {
        amount: 1490,
        currency: "RUB"
      },
      productId: "product-1",
      quantity: 1,
      size: "140 мм",
      sku: "geometricheskaya-baza-helix",
      title: "Геометрическая база Helix"
    }
  ],
  notes: "",
  orderNumber: "SP-20260524-3BE768F1",
  payment: {
    method: "AFTER_CONFIRMATION",
    status: "PENDING"
  },
  sourceSystem: "schmerzenn-print-shop",
  status: "NEW",
  totals: {
    grandTotal: {
      amount: 1840,
      currency: "RUB"
    },
    subtotal: {
      amount: 1490,
      currency: "RUB"
    }
  },
  updatedAt: "2026-05-24T10:00:00.000Z"
};

const baseCustomRequestPayload: PrintMarginCustomRequestPayload = {
  color: "Белый",
  comment: "Нужна печать корпуса",
  contractVersion: "1.0",
  createdAt: "2026-05-24T10:00:00.000Z",
  customer: {
    email: "client@example.com",
    name: "Test Client",
    phone: "+7 900 000-00-00"
  },
  entityType: "custom_request",
  estimatedPrice: null,
  file: {
    name: "model.stl",
    url: "https://shop.example.test/uploads/custom-models/model.stl"
  },
  id: "custom-request-1",
  linkedOrder: null,
  material: "PLA",
  quantity: 1,
  sourceSystem: "schmerzenn-print-shop",
  status: "NEW",
  updatedAt: "2026-05-24T10:00:00.000Z"
};

describe("PrintMargin client", () => {
  it("sends live orders to PrintMargin shop ingress endpoint with auth and idempotency key", async () => {
    const originalFetch = globalThis.fetch;
    let requestUrl: string | URL | Request | undefined;
    let requestInit: RequestInit | undefined;

    globalThis.fetch = (async (input, init) => {
      requestUrl = input;
      requestInit = init;

      return new Response(JSON.stringify({ externalId: "pm-order-123" }), {
        headers: {
          "Content-Type": "application/json"
        },
        status: 201
      });
    }) as typeof fetch;

    try {
      const result = await sendPrintMarginOrder(baseOrderPayload, {
        apiKey: "secret-token",
        baseUrl: "https://crm.example.test/api",
        mode: "live",
        timeoutMs: 1000
      });

      assert.equal(requestUrl, "https://crm.example.test/api/integrations/shop/orders/");
      assert.equal(requestInit?.method, "POST");
      assert.equal(
        (requestInit?.headers as Record<string, string>)["Authorization"],
        "Bearer secret-token"
      );
      assert.equal(
        (requestInit?.headers as Record<string, string>)["Idempotency-Key"],
        "schmerzenn-print-shop:order:order-1"
      );
      assert.equal(result.ok, true);
      assert.equal(result.crmSyncStatus, "SYNCED");
      assert.equal(result.crmExternalId, "pm-order-123");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("sends live custom requests to PrintMargin shop ingress endpoint", async () => {
    const originalFetch = globalThis.fetch;
    let requestUrl: string | URL | Request | undefined;
    let requestInit: RequestInit | undefined;

    globalThis.fetch = (async (input, init) => {
      requestUrl = input;
      requestInit = init;

      return new Response(JSON.stringify({ externalId: "pm-custom-123" }), {
        headers: {
          "Content-Type": "application/json"
        },
        status: 201
      });
    }) as typeof fetch;

    try {
      const result = await sendPrintMarginCustomRequest(baseCustomRequestPayload, {
        apiKey: "secret-token",
        baseUrl: "https://crm.example.test/api",
        mode: "live",
        timeoutMs: 1000
      });

      assert.equal(
        requestUrl,
        "https://crm.example.test/api/integrations/shop/custom-requests/"
      );
      assert.equal(
        (requestInit?.headers as Record<string, string>)["Idempotency-Key"],
        "schmerzenn-print-shop:custom_request:custom-request-1"
      );
      assert.equal(result.ok, true);
      assert.equal(result.crmSyncStatus, "SYNCED");
      assert.equal(result.crmExternalId, "pm-custom-123");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("keeps live integration not configured when PRINTMARGIN_API_URL is missing", async () => {
    const result = await sendPrintMarginOrder(baseOrderPayload, {
      apiKey: "secret-token",
      mode: "live"
    });

    assert.equal(result.ok, true);
    assert.equal(result.crmSyncStatus, "NOT_CONFIGURED");
    assert.equal(result.crmExternalId, null);
  });

  it("preserves PrintMargin JSON validation details on failed live requests", async () => {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ notes: ["This field may not be null."] }), {
        headers: {
          "Content-Type": "application/json"
        },
        status: 400
      })) as typeof fetch;

    try {
      const result = await sendPrintMarginOrder(baseOrderPayload, {
        apiKey: "secret-token",
        baseUrl: "https://crm.example.test/api",
        mode: "live",
        timeoutMs: 1000
      });

      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.match(result.error, /HTTP 400/);
        assert.match(result.error, /notes/);
        assert.match(result.error, /This field may not be null/);
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
