import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Prisma } from "@prisma/client";
import {
  createCustomOrderRequest,
  hashGuestClaimToken,
  type CreateCustomOrderDependencies
} from "./custom-order.service";
import type { CreateCustomOrderInput } from "./custom-order.validation";
import { calculatePrice } from "@/features/model-configurator/pricing";

function createCustomOrderInput(
  overrides: Partial<CreateCustomOrderInput> = {}
): CreateCustomOrderInput {
  return {
    color: "Белый",
    comment: "Need a durable prototype.",
    customerEmail: "client@example.com",
    customerName: "Test Client",
    customerPhone: "+79000000000",
    fileUrl: null,
    material: "PLA",
    infillPercent: 20,
    scalePercent: 100,
    quantity: 2,
    ...overrides
  };
}

function createCustomOrderRecord(
  args: Prisma.CustomModelRequestCreateArgs,
  id: string
) {
  const data = args.data as Prisma.CustomModelRequestUncheckedCreateInput;

  return {
    createdAt: new Date("2026-05-07T11:00:00.000Z"),
    fileName: data.fileName ?? null,
    fileUrl: data.fileUrl ?? null,
    id,
    status: "NEW"
  } as never;
}

describe("createCustomOrderRequest service", () => {
  it("associates an authenticated request with its user and creates no guest claim code", async () => {
    let createArgs: Prisma.CustomModelRequestCreateArgs | null = null;
    const dependencies: CreateCustomOrderDependencies = {
      async createCustomModelRequest(args) { createArgs = args; return createCustomOrderRecord(args, "owned-request"); },
      async saveUploadedModelFile() { throw new Error("Unexpected upload"); },
      async syncCustomRequestWithPrintMargin() { return; }
    };
    const result = await createCustomOrderRequest(createCustomOrderInput({ fileUrl: "https://example.test/model.stl" }), { modelFile: null }, dependencies, "user-123");
    const data = (createArgs as Prisma.CustomModelRequestCreateArgs | null)?.data as Prisma.CustomModelRequestUncheckedCreateInput;
    assert.equal(data.userId, "user-123");
    assert.equal(data.guestClaimTokenHash, null);
    assert.equal(result.claimToken, undefined);
  });

  it("returns a single-use guest claim code while storing only its hash", async () => {
    let createArgs: Prisma.CustomModelRequestCreateArgs | null = null;
    const dependencies: CreateCustomOrderDependencies = {
      async createCustomModelRequest(args) { createArgs = args; return createCustomOrderRecord(args, "guest-request"); },
      async saveUploadedModelFile() { throw new Error("Unexpected upload"); },
      async syncCustomRequestWithPrintMargin() { return; }
    };
    const result = await createCustomOrderRequest(createCustomOrderInput({ fileUrl: "https://example.test/model.stl" }), { modelFile: null }, dependencies);
    const data = (createArgs as Prisma.CustomModelRequestCreateArgs | null)?.data as Prisma.CustomModelRequestUncheckedCreateInput;
    assert.match(result.claimToken ?? "", /^[A-Za-z0-9_-]{43}$/);
    assert.equal(data.userId, null);
    assert.equal(data.guestClaimTokenHash, hashGuestClaimToken(result.claimToken ?? ""));
    assert.notEqual(data.guestClaimTokenHash, result.claimToken);
  });

  it("creates a custom request with uploaded file before CRM sync", async () => {
    const events: string[] = [];
    let createArgs: Prisma.CustomModelRequestCreateArgs | null = null;
    const modelFile = { name: "model.stl" } as File;
    const syncedRequestIds: string[] = [];
    const crmSyncState = new Map<
      string,
      { crmExternalId: string | null; crmSyncStatus: string }
    >();
    const dependencies: CreateCustomOrderDependencies = {
      async createCustomModelRequest(args) {
        events.push("create");
        createArgs = args;

        return createCustomOrderRecord(args, "custom-request-file");
      },
      async saveUploadedModelFile(file, field) {
        events.push("save-file");

        assert.equal(file, modelFile);
        assert.equal(field, "modelFile");

        return {
          fileName: "model.stl",
          storageKey: "78b8ee36-7105-4aa8-af18-49d15fb66df4.stl",
          geometry: { triangleCount: 1, normalizedSurfaceArea: 1 }
        };
      },
      async syncCustomRequestWithPrintMargin(requestId) {
        events.push("sync");
        syncedRequestIds.push(requestId);
        crmSyncState.set(requestId, {
          crmExternalId: "pm-custom-file",
          crmSyncStatus: "SYNCED"
        });
      }
    };

    const request = await createCustomOrderRequest(
      createCustomOrderInput({ infillPercent: 50, scalePercent: 150 }),
      { modelFile },
      dependencies
    );

    assert.deepEqual(events, ["save-file", "create", "sync"]);
    assert.deepEqual(syncedRequestIds, ["custom-request-file"]);
    assert.deepEqual(crmSyncState.get("custom-request-file"), {
      crmExternalId: "pm-custom-file",
      crmSyncStatus: "SYNCED"
    });
    assert.equal(request.fileName, "model.stl");
    assert.equal(request.fileUrl, null);
    assert.equal(request.status, "NEW");

    const data = (createArgs as Prisma.CustomModelRequestCreateArgs | null)
      ?.data as Prisma.CustomModelRequestUncheckedCreateInput;

    assert.equal(data.customerName, "Test Client");
    assert.equal(data.customerEmail, "client@example.com");
    assert.equal(data.customerPhone, "+79000000000");
    assert.equal(data.material, "PLA");
    assert.equal(data.color, "Белый");
    assert.equal(data.comment, "Need a durable prototype.");
    assert.equal(data.quantity, 2);
    assert.equal(data.fileName, "model.stl");
    assert.equal(data.fileUrl, null);
    assert.equal(data.fileStorageKey, "78b8ee36-7105-4aa8-af18-49d15fb66df4.stl");
    assert.equal(data.infillPercent, 50);
    assert.equal(data.scalePercent, 150);
    assert.equal(data.preliminaryEstimateRub, calculatePrice({
      color: "Белый", infillPercent: 50, material: "PLA", quantity: 2, scalePercent: 150
    }, { triangleCount: 1, normalizedSurfaceArea: 1 }).totalRub);
    assert.equal(data.preliminaryEstimateStatus, "UNCONFIRMED");
  });

  it("creates a custom request with external model link before CRM sync", async () => {
    const events: string[] = [];
    let createArgs: Prisma.CustomModelRequestCreateArgs | null = null;
    const dependencies: CreateCustomOrderDependencies = {
      async createCustomModelRequest(args) {
        events.push("create");
        createArgs = args;

        return createCustomOrderRecord(args, "custom-request-link");
      },
      async saveUploadedModelFile() {
        throw new Error("File save must not be called for external link.");
      },
      async syncCustomRequestWithPrintMargin(requestId) {
        events.push(`sync:${requestId}`);
      }
    };

    const request = await createCustomOrderRequest(
      createCustomOrderInput({
        fileUrl: "https://storage.example.test/models/detail.stl"
      }),
      { modelFile: null },
      dependencies
    );

    assert.deepEqual(events, ["create", "sync:custom-request-link"]);
    assert.equal(request.fileName, "detail.stl");
    assert.equal(request.fileUrl, "https://storage.example.test/models/detail.stl");

    const data = (createArgs as Prisma.CustomModelRequestCreateArgs | null)
      ?.data as Prisma.CustomModelRequestUncheckedCreateInput;

    assert.equal(data.fileName, "detail.stl");
    assert.equal(data.fileUrl, "https://storage.example.test/models/detail.stl");
    assert.equal(data.material, "PLA");
    assert.equal(data.color, "Белый");
    assert.equal(data.comment, "Need a durable prototype.");
  });

  it("keeps custom request creation successful when CRM sync is unavailable", async () => {
    let markedFailure:
      | { error: unknown; requestId: string; status: "FAILED" }
      | null = null;
    const dependencies: CreateCustomOrderDependencies = {
      async createCustomModelRequest(args) {
        return createCustomOrderRecord(args, "custom-request-failed-sync");
      },
      async markCustomRequestPrintMarginSyncFailure(requestId, error) {
        markedFailure = {
          error,
          requestId,
          status: "FAILED"
        };
      },
      async saveUploadedModelFile() {
        return {
          fileName: "model.stl",
          storageKey: "78b8ee36-7105-4aa8-af18-49d15fb66df4.stl",
          geometry: null
        };
      },
      async syncCustomRequestWithPrintMargin() {
        throw new Error("PrintMargin is unavailable");
      }
    };

    const request = await createCustomOrderRequest(
      createCustomOrderInput(),
      { modelFile: { name: "model.stl" } as File },
      dependencies
    );

    assert.equal(request.id, "custom-request-failed-sync");
    assert.equal(request.status, "NEW");
    assert.equal("crmSyncError" in request, false);
    const failure = markedFailure as {
      error: unknown;
      requestId: string;
      status: "FAILED";
    } | null;
    assert.equal(failure?.requestId, "custom-request-failed-sync");
    assert.equal(failure?.status, "FAILED");
    assert.match(
      failure?.error instanceof Error ? failure.error.message : "",
      /PrintMargin is unavailable/
    );
  });
});
