import type { CustomRequestStatus, OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import {
  assertAllowedString,
  readOptionalString,
  readRecord,
  readString
} from "@/lib/validation";

export const PRINTLAB_ORDER_STATUS_VALUES = [
  "new",
  "processing",
  "queue",
  "printing",
  "post_processing",
  "done",
  "issued",
  "cancelled"
] as const;

export const PRINTLAB_STATUS_WEBHOOK_ENTITY_TYPES = [
  "order",
  "custom_request"
] as const;

export type PrintLabOrderStatus = (typeof PRINTLAB_ORDER_STATUS_VALUES)[number];
export type PrintLabStatusWebhookEntityType =
  (typeof PRINTLAB_STATUS_WEBHOOK_ENTITY_TYPES)[number];

export type PrintLabOrderStatusWebhookInput = {
  entityType?: "order";
  orderNumber: string | null;
  printlabOrderId: string | null;
  sourceSystem: string | null;
  status: PrintLabOrderStatus;
};

export type PrintLabCustomRequestStatusWebhookInput = {
  customRequestId: string | null;
  entityType: "custom_request";
  printlabOrderId: string | null;
  sourceSystem: string | null;
  status: PrintLabOrderStatus;
};

export type PrintLabStatusWebhookInput =
  | PrintLabOrderStatusWebhookInput
  | PrintLabCustomRequestStatusWebhookInput;

export type ShopOrderStatusUpdateResult = {
  id: string;
  orderNumber: string;
  previousStatus: OrderStatus;
  status: OrderStatus;
  updated: boolean;
};

export type ShopCustomRequestStatusUpdateResult = {
  customRequestId: string;
  id: string;
  previousStatus: CustomRequestStatus;
  status: CustomRequestStatus;
  updated: boolean;
};

export type PrintLabStatusWebhookResult =
  | {
      entityType: "order";
      order: ShopOrderStatusUpdateResult;
    }
  | {
      customRequest: ShopCustomRequestStatusUpdateResult;
      entityType: "custom_request";
    };

type OrderStatusRecord = {
  crmExternalId: string | null;
  id: string;
  orderNumber: string;
  status: OrderStatus;
};

type CustomRequestStatusRecord = {
  crmExternalId: string | null;
  id: string;
  status: CustomRequestStatus;
};

export type PrintLabOrderStatusDependencies = {
  findOrderByPrintLabIdentifiers(
    input: Pick<PrintLabOrderStatusWebhookInput, "orderNumber" | "printlabOrderId">
  ): Promise<OrderStatusRecord | null>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<OrderStatusRecord>;
};

export type PrintLabCustomRequestStatusDependencies = {
  findCustomRequestByPrintLabIdentifiers(
    input: Pick<
      PrintLabCustomRequestStatusWebhookInput,
      "customRequestId" | "printlabOrderId"
    >
  ): Promise<CustomRequestStatusRecord | null>;
  updateCustomRequestStatus(
    customRequestId: string,
    status: CustomRequestStatus
  ): Promise<CustomRequestStatusRecord>;
};

export type PrintLabStatusWebhookDependencies =
  PrintLabOrderStatusDependencies & PrintLabCustomRequestStatusDependencies;

const PRINTLAB_STATUS_TO_SHOP_STATUS: Record<PrintLabOrderStatus, OrderStatus> = {
  cancelled: "CANCELLED",
  done: "READY",
  issued: "COMPLETED",
  new: "NEW",
  post_processing: "IN_PRODUCTION",
  printing: "IN_PRODUCTION",
  processing: "CONFIRMED",
  queue: "IN_PRODUCTION"
};

const PRINTLAB_STATUS_TO_CUSTOM_REQUEST_STATUS: Record<
  PrintLabOrderStatus,
  CustomRequestStatus
> = {
  cancelled: "CANCELLED",
  done: "COMPLETED",
  issued: "COMPLETED",
  new: "NEW",
  post_processing: "IN_PRODUCTION",
  printing: "IN_PRODUCTION",
  processing: "REVIEWING",
  queue: "IN_PRODUCTION"
};

const PRINTLAB_ORDER_STATUS_SET = new Set<string>(PRINTLAB_ORDER_STATUS_VALUES);
const PRINTLAB_STATUS_WEBHOOK_ENTITY_TYPE_SET = new Set<string>(
  PRINTLAB_STATUS_WEBHOOK_ENTITY_TYPES
);

const orderStatusRecordSelect = {
  crmExternalId: true,
  id: true,
  orderNumber: true,
  status: true
} as const;

const customRequestStatusRecordSelect = {
  crmExternalId: true,
  id: true,
  status: true
} as const;

function normalizePrintLabStatus(value: string) {
  return value.trim().toLowerCase();
}

function getOptionalWebhookString(
  record: Record<string, unknown>,
  field: string,
  max = 128
) {
  return readOptionalString(record, field, {
    max
  });
}

function parsePrintLabOrderStatus(status: string): PrintLabOrderStatus {
  const normalizedStatus = normalizePrintLabStatus(status);

  return assertAllowedString(
    normalizedStatus,
    PRINTLAB_ORDER_STATUS_SET,
    "status",
    "PrintLab order status is unsupported"
  ) as PrintLabOrderStatus;
}

function parsePrintLabWebhookEntityType(
  record: Record<string, unknown>
): PrintLabStatusWebhookEntityType {
  const rawEntityType =
    getOptionalWebhookString(record, "entityType", 32) ??
    getOptionalWebhookString(record, "entity", 32);

  if (!rawEntityType) {
    return "order";
  }

  return assertAllowedString(
    rawEntityType.trim().toLowerCase(),
    PRINTLAB_STATUS_WEBHOOK_ENTITY_TYPE_SET,
    "entityType",
    "PrintLab webhook entity type is unsupported"
  ) as PrintLabStatusWebhookEntityType;
}

export function mapPrintLabOrderStatusToShopStatus(status: string): OrderStatus {
  const printLabStatus = parsePrintLabOrderStatus(status);

  return PRINTLAB_STATUS_TO_SHOP_STATUS[printLabStatus];
}

export function mapPrintLabOrderStatusToCustomRequestStatus(
  status: string
): CustomRequestStatus {
  const printLabStatus = parsePrintLabOrderStatus(status);

  return PRINTLAB_STATUS_TO_CUSTOM_REQUEST_STATUS[printLabStatus];
}

export function parsePrintLabOrderStatusWebhookPayload(
  payload: unknown
): PrintLabStatusWebhookInput {
  const record = readRecord(payload);
  const entityType = parsePrintLabWebhookEntityType(record);
  const printlabOrderId =
    getOptionalWebhookString(record, "printlabOrderId") ??
    getOptionalWebhookString(record, "externalId") ??
    getOptionalWebhookString(record, "crmExternalId");
  const status = parsePrintLabOrderStatus(
    readString(record, "status", {
      max: 50,
      min: 2
    })
  );

  if (entityType === "custom_request") {
    const customRequestId =
      getOptionalWebhookString(record, "customRequestId") ??
      getOptionalWebhookString(record, "shopCustomRequestId") ??
      getOptionalWebhookString(record, "requestId");

    if (!customRequestId && !printlabOrderId) {
      throw new BadRequestError(
        "customRequestId or printlabOrderId is required",
        {
          field: "customRequestId"
        }
      );
    }

    return {
      customRequestId,
      entityType,
      printlabOrderId,
      sourceSystem: getOptionalWebhookString(record, "sourceSystem", 64),
      status
    };
  }

  const orderNumber = getOptionalWebhookString(record, "orderNumber");

  if (!orderNumber && !printlabOrderId) {
    throw new BadRequestError(
      "orderNumber or printlabOrderId is required",
      {
        field: "orderNumber"
      }
    );
  }

  return {
    entityType,
    orderNumber,
    printlabOrderId,
    sourceSystem: getOptionalWebhookString(record, "sourceSystem", 64),
    status
  };
}

type WebhookTokenEnvironment = Record<string, string | undefined>;

export function getPrintLabStatusWebhookToken(
  env: WebhookTokenEnvironment = process.env
) {
  return (
    env.PRINTLAB_STATUS_WEBHOOK_TOKEN?.trim() ||
    env.PRINTMARGIN_STATUS_WEBHOOK_TOKEN?.trim() ||
    undefined
  );
}

export function isPrintLabStatusWebhookAuthorized(
  authorizationHeader: string | null,
  env: WebhookTokenEnvironment = process.env
) {
  const token = getPrintLabStatusWebhookToken(env);

  if (!token || !authorizationHeader) {
    return false;
  }

  const [scheme, value] = authorizationHeader.trim().split(/\s+/, 2);

  return scheme?.toLowerCase() === "bearer" && value === token;
}

async function findOrderByPrintLabIdentifiers({
  orderNumber,
  printlabOrderId
}: Pick<
  PrintLabOrderStatusWebhookInput,
  "orderNumber" | "printlabOrderId"
>): Promise<OrderStatusRecord | null> {
  const filters = [
    orderNumber ? { orderNumber } : null,
    printlabOrderId ? { crmExternalId: printlabOrderId } : null
  ].filter(Boolean) as Array<{ crmExternalId: string } | { orderNumber: string }>;

  if (filters.length === 0) {
    return null;
  }

  const orders = await prisma.order.findMany({
    select: orderStatusRecordSelect,
    take: 2,
    where: {
      OR: filters
    }
  });

  if (orders.length > 1) {
    throw new BadRequestError(
      "orderNumber and printlabOrderId refer to different orders",
      {
        field: "orderNumber"
      }
    );
  }

  return orders[0] ?? null;
}

async function findCustomRequestByPrintLabIdentifiers({
  customRequestId,
  printlabOrderId
}: Pick<
  PrintLabCustomRequestStatusWebhookInput,
  "customRequestId" | "printlabOrderId"
>): Promise<CustomRequestStatusRecord | null> {
  const filters = [
    customRequestId ? { id: customRequestId } : null,
    printlabOrderId ? { crmExternalId: printlabOrderId } : null
  ].filter(Boolean) as Array<{ crmExternalId: string } | { id: string }>;

  if (filters.length === 0) {
    return null;
  }

  const customRequests = await prisma.customModelRequest.findMany({
    select: customRequestStatusRecordSelect,
    take: 2,
    where: {
      OR: filters
    }
  });

  if (customRequests.length > 1) {
    throw new BadRequestError(
      "customRequestId and printlabOrderId refer to different custom requests",
      {
        field: "customRequestId"
      }
    );
  }

  return customRequests[0] ?? null;
}

const defaultPrintLabOrderStatusDependencies: PrintLabOrderStatusDependencies = {
  findOrderByPrintLabIdentifiers,
  async updateOrderStatus(orderId, status) {
    return prisma.order.update({
      data: {
        status
      },
      select: orderStatusRecordSelect,
      where: {
        id: orderId
      }
    });
  }
};

const defaultPrintLabCustomRequestStatusDependencies: PrintLabCustomRequestStatusDependencies =
  {
    findCustomRequestByPrintLabIdentifiers,
    async updateCustomRequestStatus(customRequestId, status) {
      return prisma.customModelRequest.update({
        data: {
          status
        },
        select: customRequestStatusRecordSelect,
        where: {
          id: customRequestId
        }
      });
    }
  };

const defaultPrintLabStatusWebhookDependencies: PrintLabStatusWebhookDependencies =
  {
    ...defaultPrintLabOrderStatusDependencies,
    ...defaultPrintLabCustomRequestStatusDependencies
  };

export async function applyPrintLabOrderStatusWebhook(
  input: PrintLabOrderStatusWebhookInput,
  dependencies = defaultPrintLabOrderStatusDependencies
): Promise<ShopOrderStatusUpdateResult> {
  const order = await dependencies.findOrderByPrintLabIdentifiers(input);

  if (!order) {
    throw new NotFoundError("Shop order was not found for PrintLab status webhook", {
      orderNumber: input.orderNumber ?? undefined,
      printlabOrderId: input.printlabOrderId ?? undefined
    });
  }

  const nextStatus = PRINTLAB_STATUS_TO_SHOP_STATUS[input.status];

  if (order.status === nextStatus) {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      previousStatus: order.status,
      status: order.status,
      updated: false
    };
  }

  const updatedOrder = await dependencies.updateOrderStatus(order.id, nextStatus);

  return {
    id: updatedOrder.id,
    orderNumber: updatedOrder.orderNumber,
    previousStatus: order.status,
    status: updatedOrder.status,
    updated: true
  };
}

export async function applyPrintLabCustomRequestStatusWebhook(
  input: PrintLabCustomRequestStatusWebhookInput,
  dependencies = defaultPrintLabCustomRequestStatusDependencies
): Promise<ShopCustomRequestStatusUpdateResult> {
  const customRequest =
    await dependencies.findCustomRequestByPrintLabIdentifiers(input);

  if (!customRequest) {
    throw new NotFoundError(
      "Shop custom request was not found for PrintLab status webhook",
      {
        customRequestId: input.customRequestId ?? undefined,
        printlabOrderId: input.printlabOrderId ?? undefined
      }
    );
  }

  const nextStatus = PRINTLAB_STATUS_TO_CUSTOM_REQUEST_STATUS[input.status];

  if (customRequest.status === nextStatus) {
    return {
      customRequestId: customRequest.id,
      id: customRequest.id,
      previousStatus: customRequest.status,
      status: customRequest.status,
      updated: false
    };
  }

  const updatedCustomRequest = await dependencies.updateCustomRequestStatus(
    customRequest.id,
    nextStatus
  );

  return {
    customRequestId: updatedCustomRequest.id,
    id: updatedCustomRequest.id,
    previousStatus: customRequest.status,
    status: updatedCustomRequest.status,
    updated: true
  };
}

export async function applyPrintLabStatusWebhook(
  input: PrintLabStatusWebhookInput,
  dependencies = defaultPrintLabStatusWebhookDependencies
): Promise<PrintLabStatusWebhookResult> {
  if (input.entityType === "custom_request") {
    return {
      customRequest: await applyPrintLabCustomRequestStatusWebhook(
        input,
        dependencies
      ),
      entityType: "custom_request"
    };
  }

  return {
    entityType: "order",
    order: await applyPrintLabOrderStatusWebhook(input, dependencies)
  };
}
