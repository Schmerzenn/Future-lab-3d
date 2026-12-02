import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapCustomRequestToPrintMarginPayload,
  mapOrderToPrintMarginPayload,
  type PrintMarginCustomRequestRecord,
  type PrintMarginOrderRecord
} from "./printmargin.mapper";
import { verifySignedModelDownload } from "@/features/uploads/private-model.storage";

function assertNoUndefined(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(assertNoUndefined);
    return;
  }

  if (value && typeof value === "object") {
    for (const [key, nestedValue] of Object.entries(value)) {
      assert.notEqual(nestedValue, undefined, `${key} must not be undefined`);
      assertNoUndefined(nestedValue);
    }
  }
}

describe("PrintMargin mapper", () => {
  it("maps order record to stable CRM payload", () => {
    const order = {
      comment: "   ",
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
          color: "White",
          customOptions: {
            color: "White",
            material: "PLA",
            size: "M"
          },
          material: "PLA",
          priceSnapshot: 1200,
          productId: "product-1",
          quantity: 2,
          size: "M",
          slugSnapshot: "test-product",
          titleSnapshot: "Test product"
        }
      ],
      orderNumber: "SP-20260507-ABCDEF12",
      paymentMethod: "BANK_TRANSFER",
      paymentStatus: "PENDING",
      status: "NEW",
      subtotal: 2400,
      total: 2750,
      updatedAt: new Date("2026-05-07T10:05:00.000Z")
    } as unknown as PrintMarginOrderRecord;

    const payload = mapOrderToPrintMarginPayload(order);

    assert.equal(payload.entityType, "order");
    assert.equal(payload.contractVersion, "1.0");
    assert.equal(payload.sourceSystem, "schmerzenn-print-shop");
    assert.equal(payload.customer.email, "client@example.com");
    assert.equal(payload.createdAt, "2026-05-07T10:00:00.000Z");
    assert.equal(payload.updatedAt, "2026-05-07T10:05:00.000Z");
    assert.equal(payload.items[0]?.sku, "test-product");
    assert.equal(payload.items[0]?.lineTotal.amount, 2400);
    assert.equal(payload.notes, "");
    assert.deepEqual(payload.totals, {
      grandTotal: {
        amount: 2750,
        currency: "RUB"
      },
      subtotal: {
        amount: 2400,
        currency: "RUB"
      }
    });
    assert.equal("crm" in payload, false);
    assertNoUndefined(payload);
  });

  it("maps custom request record with uploaded file to CRM payload", () => {
    const originalShopPublicUrl = process.env.SHOP_PUBLIC_URL;
    process.env.SHOP_PUBLIC_URL = "https://shop.example.test";

    const request = {
      color: "White",
      comment: "   ",
      createdAt: new Date("2026-05-07T11:00:00.000Z"),
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      estimatedPrice: 1500,
      fileName: "model.stl",
      fileUrl: "/uploads/custom-models/model.stl",
      id: "custom-request-1",
      linkedOrder: null,
      material: "PETG",
      quantity: 3,
      status: "NEW",
      updatedAt: new Date("2026-05-07T11:05:00.000Z")
    } as unknown as PrintMarginCustomRequestRecord;

    try {
      const payload = mapCustomRequestToPrintMarginPayload(request);

      assert.equal(payload.entityType, "custom_request");
      assert.equal(payload.contractVersion, "1.0");
      assert.equal(payload.sourceSystem, "schmerzenn-print-shop");
      assert.equal(payload.createdAt, "2026-05-07T11:00:00.000Z");
      assert.equal(payload.updatedAt, "2026-05-07T11:05:00.000Z");
      assert.equal(payload.material, "PETG");
      assert.equal(payload.comment, "");
      assert.deepEqual(payload.file, {
        name: "model.stl",
        url: "https://shop.example.test/uploads/custom-models/model.stl"
      });
      assert.deepEqual(payload.estimatedPrice, {
        amount: 1500,
        currency: "RUB"
      });
      assert.equal("crm" in payload, false);
      assertNoUndefined(payload);
    } finally {
      if (originalShopPublicUrl === undefined) {
        delete process.env.SHOP_PUBLIC_URL;
      } else {
        process.env.SHOP_PUBLIC_URL = originalShopPublicUrl;
      }
    }
  });

  it("keeps external custom request file URL unchanged", () => {
    const request = {
      color: "White",
      comment: "Need strong part",
      createdAt: new Date("2026-05-07T11:00:00.000Z"),
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      estimatedPrice: null,
      fileName: "external-model.stl",
      fileUrl: "https://storage.example.test/models/external-model.stl",
      id: "custom-request-2",
      linkedOrder: null,
      material: "PETG",
      quantity: 1,
      status: "NEW",
      updatedAt: new Date("2026-05-07T11:05:00.000Z")
    } as unknown as PrintMarginCustomRequestRecord;

    const payload = mapCustomRequestToPrintMarginPayload(request);

    assert.deepEqual(payload.file, {
      name: "external-model.stl",
      url: "https://storage.example.test/models/external-model.stl"
    });
    const previousMode = process.env.PRINTMARGIN_INTEGRATION_MODE;
    const previousShopUrl = process.env.SHOP_PUBLIC_URL;
    process.env.PRINTMARGIN_INTEGRATION_MODE = "live";
    process.env.SHOP_PUBLIC_URL = "https://shop.example.com";
    try {
      assert.throws(() => mapCustomRequestToPrintMarginPayload({ ...request, fileUrl: "http://localhost:3000/model.stl" }), /public HTTPS/);
      assert.throws(() => mapCustomRequestToPrintMarginPayload({ ...request, fileUrl: "/api/admin/custom-orders/1/model" }), /admin authentication/);
    } finally {
      if (previousMode === undefined) delete process.env.PRINTMARGIN_INTEGRATION_MODE;
      else process.env.PRINTMARGIN_INTEGRATION_MODE = previousMode;
      if (previousShopUrl === undefined) delete process.env.SHOP_PUBLIC_URL;
      else process.env.SHOP_PUBLIC_URL = previousShopUrl;
    }
  });

  it("adds scale and infill to the existing CRM comment field without sending the preview price", () => {
    const request = {
      color: "Белый",
      comment: "Prototype",
      createdAt: new Date("2026-05-07T11:00:00.000Z"),
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      estimatedPrice: null,
      preliminaryEstimateRub: 999999,
      fileName: "model.obj",
      fileStorageKey: "78b8ee36-7105-4aa8-af18-49d15fb66df4.obj",
      fileUrl: null,
      id: "custom-request-settings",
      infillPercent: 50,
      linkedOrder: null,
      material: "PLA",
      quantity: 2,
      scalePercent: 150,
      modelUnit: "cm",
      status: "NEW",
      updatedAt: new Date("2026-05-07T11:05:00.000Z")
    } as unknown as PrintMarginCustomRequestRecord;
    const payload = mapCustomRequestToPrintMarginPayload(request);
    assert.match(payload.comment, /infillPercent=50/);
    assert.match(payload.comment, /scalePercent=150/);
    assert.match(payload.comment, /modelUnit=cm/);
    assert.equal(payload.estimatedPrice, null);
    assert.match(payload.file.url, /\/api\/admin\/custom-orders\/custom-request-settings\/model$/);

    const previousMode = process.env.PRINTMARGIN_INTEGRATION_MODE;
    const previousSecret = process.env.MODEL_DOWNLOAD_SECRET;
    const previousShopUrl = process.env.SHOP_PUBLIC_URL;
    process.env.PRINTMARGIN_INTEGRATION_MODE = "live";
    process.env.MODEL_DOWNLOAD_SECRET = "a-test-secret-at-least-thirty-two-characters-long";
    process.env.SHOP_PUBLIC_URL = "https://shop.example.com";
    try {
      const livePayload = mapCustomRequestToPrintMarginPayload(request);
      const url = new URL(livePayload.file.url);
      assert.equal(url.origin, "https://shop.example.com");
      assert.match(url.pathname, /^\/api\/custom-order-files\//);
      assert.equal(verifySignedModelDownload(request.id, url.searchParams.get("expires"), url.searchParams.get("signature")), true);
      assert.equal(livePayload.estimatedPrice, null);
      process.env.SHOP_PUBLIC_URL = "http://localhost:3000";
      assert.throws(() => mapCustomRequestToPrintMarginPayload(request), /public HTTPS/);
      process.env.SHOP_PUBLIC_URL = "https://10.0.0.1";
      assert.throws(() => mapCustomRequestToPrintMarginPayload(request), /public HTTPS/);
      delete process.env.SHOP_PUBLIC_URL;
      assert.throws(() => mapCustomRequestToPrintMarginPayload(request), /explicit public HTTPS/);
      process.env.SHOP_PUBLIC_URL = "https://shop.example.com";
      delete process.env.MODEL_DOWNLOAD_SECRET;
      assert.throws(() => mapCustomRequestToPrintMarginPayload(request), /MODEL_DOWNLOAD_SECRET/);
    } finally {
      if (previousMode === undefined) delete process.env.PRINTMARGIN_INTEGRATION_MODE;
      else process.env.PRINTMARGIN_INTEGRATION_MODE = previousMode;
      if (previousSecret === undefined) delete process.env.MODEL_DOWNLOAD_SECRET;
      else process.env.MODEL_DOWNLOAD_SECRET = previousSecret;
      if (previousShopUrl === undefined) delete process.env.SHOP_PUBLIC_URL;
      else process.env.SHOP_PUBLIC_URL = previousShopUrl;
    }
  });

  it("normalizes optional fields to values accepted by PrintMargin", () => {
    const order = {
      comment: null,
      createdAt: new Date("2026-05-07T10:00:00.000Z"),
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      deliveryAddress: null,
      deliveryMethod: "PICKUP",
      deliveryPrice: 0,
      id: "order-optional-fields",
      items: [
        {
          color: null,
          customOptions: null,
          material: null,
          priceSnapshot: 500,
          productId: "product-1",
          quantity: 1,
          size: null,
          slugSnapshot: "optional-product",
          titleSnapshot: "Optional product"
        }
      ],
      orderNumber: "SP-20260507-OPTIONAL",
      paymentMethod: "AGREEMENT_AFTER_REVIEW",
      paymentStatus: "NOT_REQUIRED",
      status: "NEW",
      subtotal: 500,
      total: 500,
      updatedAt: new Date("2026-05-07T10:00:00.000Z")
    } as unknown as PrintMarginOrderRecord;

    const payload = mapOrderToPrintMarginPayload(order);

    assert.equal(payload.delivery.address, "");
    assert.equal(payload.items[0]?.color, "");
    assert.equal(payload.items[0]?.material, "");
    assert.equal(payload.items[0]?.size, "");
    assert.deepEqual(payload.items[0]?.customOptions, {});
    assert.equal(payload.notes, "");
  });

  it("rejects custom request payload without file or external link", () => {
    const request = {
      color: "White",
      comment: "Need strong part",
      createdAt: new Date("2026-05-07T11:00:00.000Z"),
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      estimatedPrice: null,
      fileName: null,
      fileUrl: null,
      id: "custom-request-3",
      linkedOrder: null,
      material: "PETG",
      quantity: 1,
      status: "NEW",
      updatedAt: new Date("2026-05-07T11:05:00.000Z")
    } as unknown as PrintMarginCustomRequestRecord;

    assert.throws(
      () => mapCustomRequestToPrintMarginPayload(request),
      /without model file or external file URL/
    );
  });
});
