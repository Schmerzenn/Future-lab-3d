import type { CrmSyncStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  mapCustomRequestToPrintMarginPayload,
  mapOrderToPrintMarginPayload,
  printMarginCustomRequestSelect,
  printMarginOrderSelect,
  type PrintMarginCustomRequestRecord,
  type PrintMarginOrderRecord
} from "./printmargin.mapper";
import {
  sendPrintMarginCustomRequest,
  sendPrintMarginOrder
} from "./printmargin.client";
import type { PrintMarginSendResult } from "./printmargin.types";

type SyncUpdateData = {
  crmExternalId: string | null;
  crmSyncError: string | null;
  crmSyncStatus: CrmSyncStatus;
};

type CrmSyncResult = SyncUpdateData & {
  id: string;
};

export type PrintMarginSyncDependencies = {
  findCustomRequestForSync(requestId: string): Promise<PrintMarginCustomRequestRecord>;
  findOrderForSync(orderId: string): Promise<PrintMarginOrderRecord>;
  sendCustomRequestPayload(
    payload: ReturnType<typeof mapCustomRequestToPrintMarginPayload>
  ): Promise<PrintMarginSendResult>;
  sendOrderPayload(
    payload: ReturnType<typeof mapOrderToPrintMarginPayload>
  ): Promise<PrintMarginSendResult>;
  updateCustomRequestSyncState(
    requestId: string,
    data: SyncUpdateData
  ): Promise<CrmSyncResult>;
  updateOrderSyncState(
    orderId: string,
    data: SyncUpdateData
  ): Promise<CrmSyncResult>;
};

const crmSyncResultSelect = {
  crmExternalId: true,
  crmSyncError: true,
  crmSyncStatus: true,
  id: true
} as const;

function truncateSyncError(value: string) {
  return value.length > 1000 ? `${value.slice(0, 997)}...` : value;
}

function mapSyncResultToUpdateData(
  result: PrintMarginSendResult
): SyncUpdateData {
  if (!result.ok) {
    return {
      crmExternalId: null,
      crmSyncError: truncateSyncError(result.error),
      crmSyncStatus: result.crmSyncStatus
    };
  }

  return {
    crmExternalId: result.crmExternalId,
    crmSyncError: null,
    crmSyncStatus: result.crmSyncStatus
  };
}

function mapUnexpectedErrorToUpdateData(error: unknown): SyncUpdateData {
  return {
    crmExternalId: null,
    crmSyncError: truncateSyncError(
      error instanceof Error ? error.message : "Unknown PrintMargin sync error."
    ),
    crmSyncStatus: "FAILED"
  };
}

const defaultPrintMarginSyncDependencies: PrintMarginSyncDependencies = {
  async findCustomRequestForSync(requestId) {
    return prisma.customModelRequest.findUniqueOrThrow({
      select: printMarginCustomRequestSelect,
      where: {
        id: requestId
      }
    });
  },
  async findOrderForSync(orderId) {
    return prisma.order.findUniqueOrThrow({
      select: printMarginOrderSelect,
      where: {
        id: orderId
      }
    });
  },
  sendCustomRequestPayload: sendPrintMarginCustomRequest,
  sendOrderPayload: sendPrintMarginOrder,
  async updateCustomRequestSyncState(requestId, data) {
    return prisma.customModelRequest.update({
      data,
      select: crmSyncResultSelect,
      where: {
        id: requestId
      }
    });
  },
  async updateOrderSyncState(orderId, data) {
    return prisma.order.update({
      data,
      select: crmSyncResultSelect,
      where: {
        id: orderId
      }
    });
  }
};

export async function syncOrderWithPrintMargin(
  orderId: string,
  dependencies = defaultPrintMarginSyncDependencies
) {
  await dependencies.updateOrderSyncState(orderId, {
    crmExternalId: null,
    crmSyncError: null,
    crmSyncStatus: "PENDING"
  });

  try {
    const order = await dependencies.findOrderForSync(orderId);
    const payload = mapOrderToPrintMarginPayload(order);
    const result = await dependencies.sendOrderPayload(payload);

    return dependencies.updateOrderSyncState(
      orderId,
      mapSyncResultToUpdateData(result)
    );
  } catch (error) {
    return dependencies.updateOrderSyncState(
      orderId,
      mapUnexpectedErrorToUpdateData(error)
    );
  }
}

export async function syncCustomRequestWithPrintMargin(
  requestId: string,
  dependencies = defaultPrintMarginSyncDependencies
) {
  await dependencies.updateCustomRequestSyncState(requestId, {
    crmExternalId: null,
    crmSyncError: null,
    crmSyncStatus: "PENDING"
  });

  try {
    const request = await dependencies.findCustomRequestForSync(requestId);
    const payload = mapCustomRequestToPrintMarginPayload(request);
    const result = await dependencies.sendCustomRequestPayload(payload);

    return dependencies.updateCustomRequestSyncState(
      requestId,
      mapSyncResultToUpdateData(result)
    );
  } catch (error) {
    return dependencies.updateCustomRequestSyncState(
      requestId,
      mapUnexpectedErrorToUpdateData(error)
    );
  }
}
