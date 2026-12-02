import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapAdminCustomOrderDetail } from "./custom-order.service";

describe("admin custom request details", () => {
  it("exposes saved settings, private file and unconfirmed estimate", () => {
    const record = {
      color: "Белый",
      comment: "Prototype",
      createdAt: new Date("2026-05-07T11:00:00.000Z"),
      crmExternalId: null,
      crmSyncError: null,
      crmSyncStatus: "NOT_CONFIGURED",
      customerEmail: "client@example.com",
      customerName: "Test Client",
      customerPhone: "+79000000000",
      estimatedPrice: null,
      preliminaryEstimateRub: 2500,
      preliminaryEstimateStatus: "UNCONFIRMED",
      fileName: "model.stl",
      fileStorageKey: "78b8ee36-7105-4aa8-af18-49d15fb66df4.stl",
      fileUrl: null,
      id: "request-1",
      infillPercent: 50,
      linkedOrder: null,
      material: "PLA",
      quantity: 2,
      scalePercent: 150,
      status: "NEW",
      updatedAt: new Date("2026-05-07T11:00:00.000Z")
    } as unknown as Parameters<typeof mapAdminCustomOrderDetail>[0];
    const dto = mapAdminCustomOrderDetail(record);
    assert.equal(dto.infillPercent, 50);
    assert.equal(dto.scalePercent, 150);
    assert.equal(dto.preliminaryEstimateRub, 2500);
    assert.equal(dto.preliminaryEstimateStatus, "UNCONFIRMED");
    assert.equal(dto.estimatedPrice, null);
    assert.equal(dto.fileUrl, null);
    assert.match(dto.fileStorageKey ?? "", /\.stl$/);
  });
});
