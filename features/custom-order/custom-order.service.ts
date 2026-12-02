import type { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import {
  mapCustomRequestToPrintMarginPayload,
  printMarginCustomRequestSelect
} from "@/features/integrations/printmargin.mapper";
import { syncCustomRequestWithPrintMargin } from "@/features/integrations/printmargin.sync";
import { prisma } from "@/lib/db/prisma";
import { saveUploadedModelFile } from "@/features/uploads/upload.service";
import { removePrivateModelFile } from "@/features/uploads/private-model.storage";
import { calculatePrice, type GeometryMetrics } from "@/features/model-configurator/pricing";
import { isPrintColor, isPrintMaterial } from "@/features/model-configurator/print-settings.types";
import { NotFoundError } from "@/lib/errors";
import type {
  CreateCustomOrderFiles,
  CreateCustomOrderInput
} from "./custom-order.validation";

const customOrderCreatedSelect = {
  createdAt: true,
  fileName: true,
  fileUrl: true,
  id: true,
  status: true
} satisfies Prisma.CustomModelRequestSelect;

type CustomOrderCreatedRecord = Prisma.CustomModelRequestGetPayload<{
  select: typeof customOrderCreatedSelect;
}>;

type SavedCustomOrderFile = {
  fileName: string;
  storageKey: string;
  geometry: GeometryMetrics | null;
};

export type CreateCustomOrderDependencies = {
  createCustomModelRequest(
    args: Prisma.CustomModelRequestCreateArgs
  ): Promise<CustomOrderCreatedRecord>;
  markCustomRequestPrintMarginSyncFailure?(
    requestId: string,
    error: unknown
  ): Promise<unknown>;
  saveUploadedModelFile(file: File, field: string): Promise<SavedCustomOrderFile>;
  removePrivateModelFile?(storageKey: string): Promise<void>;
  syncCustomRequestWithPrintMargin(requestId: string): Promise<unknown>;
};

export type CustomOrderCreatedDto = {
  createdAt: string;
  fileName: string | null;
  fileUrl: string | null;
  id: string;
  status: string;
  claimToken?: string;
};

export function hashGuestClaimToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function getFileNameFromUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    const pathname = new URL(value).pathname;
    const fileName = pathname.split("/").pop();

    return fileName ? decodeURIComponent(fileName) : null;
  } catch {
    return null;
  }
}

function mapCustomOrderCreated(
  request: CustomOrderCreatedRecord
): CustomOrderCreatedDto {
  return {
    createdAt: request.createdAt.toISOString(),
    fileName: request.fileName,
    fileUrl: request.fileUrl,
    id: request.id,
    status: request.status
  };
}

async function resolveCustomOrderFile(
  input: CreateCustomOrderInput,
  files: CreateCustomOrderFiles,
  dependencies: CreateCustomOrderDependencies
) {
  if (files.modelFile) {
    const savedFile = await dependencies.saveUploadedModelFile(
      files.modelFile,
      "modelFile"
    );

    return {
      fileName: savedFile.fileName,
      fileUrl: null,
      fileStorageKey: savedFile.storageKey,
      geometry: savedFile.geometry
    };
  }

  return {
    fileName: getFileNameFromUrl(input.fileUrl),
    fileUrl: input.fileUrl,
    fileStorageKey: null,
    geometry: null
  };
}

function truncateCustomRequestSyncError(value: string) {
  return value.length > 1000 ? `${value.slice(0, 997)}...` : value;
}

function getCustomRequestSyncErrorMessage(error: unknown) {
  return truncateCustomRequestSyncError(
    error instanceof Error ? error.message : "Unknown PrintMargin sync error."
  );
}

async function markCustomRequestPrintMarginSyncFailure(
  requestId: string,
  error: unknown
) {
  return prisma.customModelRequest.update({
    data: {
      crmExternalId: null,
      crmSyncError: getCustomRequestSyncErrorMessage(error),
      crmSyncStatus: "FAILED"
    },
    where: {
      id: requestId
    }
  });
}

const defaultCreateCustomOrderDependencies: CreateCustomOrderDependencies = {
  createCustomModelRequest(args) {
    return prisma.customModelRequest.create(
      args
    ) as unknown as Promise<CustomOrderCreatedRecord>;
  },
  markCustomRequestPrintMarginSyncFailure,
  saveUploadedModelFile,
  removePrivateModelFile,
  syncCustomRequestWithPrintMargin
};

async function syncCustomRequestWithoutBlockingSubmit(
  requestId: string,
  dependencies: CreateCustomOrderDependencies
) {
  try {
    await dependencies.syncCustomRequestWithPrintMargin(requestId);
  } catch (error) {
    const markFailure =
      dependencies.markCustomRequestPrintMarginSyncFailure ??
      defaultCreateCustomOrderDependencies.markCustomRequestPrintMarginSyncFailure;

    if (!markFailure) {
      return;
    }

    try {
      await markFailure(requestId, error);
    } catch {
      // The request response must not expose CRM or CRM-status persistence errors.
    }
  }
}

export async function createCustomOrderRequest(
  input: CreateCustomOrderInput,
  files: CreateCustomOrderFiles,
  dependencies: CreateCustomOrderDependencies = defaultCreateCustomOrderDependencies,
  userId?: string
) {
  const claimToken = userId ? undefined : randomBytes(32).toString("base64url");
  const resolvedFile = await resolveCustomOrderFile(input, files, dependencies);
  let request: CustomOrderCreatedRecord;
  try {
    let preliminaryEstimateRub: number | null = null;
    if (resolvedFile.geometry && isPrintMaterial(input.material) && isPrintColor(input.color)) {
      preliminaryEstimateRub = calculatePrice({
        color: input.color,
        infillPercent: input.infillPercent,
        material: input.material,
        modelUnit: input.modelUnit ?? "mm",
        quantity: input.quantity,
        scalePercent: input.scalePercent
      }, resolvedFile.geometry).totalRub;
    }
    request = await dependencies.createCustomModelRequest({
      data: {
        userId: userId ?? null,
        guestClaimTokenHash: claimToken ? hashGuestClaimToken(claimToken) : null,
        color: input.color,
        comment: input.comment,
        customerEmail: input.customerEmail,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        fileName: resolvedFile.fileName,
        fileStorageKey: resolvedFile.fileStorageKey,
        fileUrl: resolvedFile.fileUrl,
        infillPercent: input.infillPercent,
        material: input.material,
        modelUnit: input.modelUnit ?? "mm",
        preliminaryEstimateRub,
        preliminaryEstimateStatus: preliminaryEstimateRub === null ? null : "UNCONFIRMED",
        quantity: input.quantity,
        scalePercent: input.scalePercent
      },
      select: customOrderCreatedSelect
    });
  } catch (error) {
    if (resolvedFile.fileStorageKey) {
      try {
        await (dependencies.removePrivateModelFile ?? removePrivateModelFile)(resolvedFile.fileStorageKey);
      } catch {
        // Preserve the database error; storage cleanup can be retried separately.
      }
    }
    throw error;
  }
  await syncCustomRequestWithoutBlockingSubmit(request.id, dependencies);

  return {
    ...mapCustomOrderCreated(request),
    ...(claimToken ? { claimToken } : {})
  };
}

export async function getCustomRequestPrintMarginPayload(requestId: string) {
  const request = await prisma.customModelRequest.findUnique({
    select: printMarginCustomRequestSelect,
    where: {
      id: requestId
    }
  });

  if (!request) {
    throw new NotFoundError("Custom request not found", { requestId });
  }

  return mapCustomRequestToPrintMarginPayload(request);
}
