import type { CrmSyncStatus, CustomRequestStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors";

const adminCustomOrderListSelect = {
  color: true,
  createdAt: true,
  crmExternalId: true,
  crmSyncError: true,
  crmSyncStatus: true,
  customerEmail: true,
  customerName: true,
  customerPhone: true,
  estimatedPrice: true,
  preliminaryEstimateRub: true,
  preliminaryEstimateStatus: true,
  fileName: true,
  fileStorageKey: true,
  fileUrl: true,
  id: true,
  material: true,
  infillPercent: true,
  scalePercent: true,
  modelUnit: true,
  quantity: true,
  status: true,
  updatedAt: true
} satisfies Prisma.CustomModelRequestSelect;

const adminCustomOrderDetailSelect = {
  ...adminCustomOrderListSelect,
  comment: true,
  linkedOrder: {
    select: {
      id: true,
      orderNumber: true,
      status: true
    }
  }
} satisfies Prisma.CustomModelRequestSelect;

type AdminCustomOrderListRecord = Prisma.CustomModelRequestGetPayload<{
  select: typeof adminCustomOrderListSelect;
}>;

type AdminCustomOrderDetailRecord = Prisma.CustomModelRequestGetPayload<{
  select: typeof adminCustomOrderDetailSelect;
}>;

export type AdminCustomOrderListItemDto = {
  color: string | null;
  createdAt: string;
  crmExternalId: string | null;
  crmSyncError: string | null;
  crmSyncStatus: CrmSyncStatus;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  estimatedPrice: number | null;
  preliminaryEstimateRub: number | null;
  preliminaryEstimateStatus: "UNCONFIRMED" | null;
  fileName: string | null;
  fileStorageKey: string | null;
  fileUrl: string | null;
  id: string;
  material: string | null;
  infillPercent: number | null;
  scalePercent: number | null;
  modelUnit: string;
  quantity: number;
  status: CustomRequestStatus;
  updatedAt: string;
};

export type AdminCustomOrderDetailDto = AdminCustomOrderListItemDto & {
  comment: string | null;
  linkedOrder: {
    id: string;
    orderNumber: string;
    status: string;
  } | null;
};

type GetAdminCustomOrdersInput = {
  status?: CustomRequestStatus;
};

function decimalToNumber(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

function mapAdminCustomOrderListItem(
  request: AdminCustomOrderListRecord
): AdminCustomOrderListItemDto {
  return {
    color: request.color,
    createdAt: request.createdAt.toISOString(),
    crmExternalId: request.crmExternalId,
    crmSyncError: request.crmSyncError,
    crmSyncStatus: request.crmSyncStatus,
    customerEmail: request.customerEmail,
    customerName: request.customerName,
    customerPhone: request.customerPhone,
    estimatedPrice: decimalToNumber(request.estimatedPrice),
    preliminaryEstimateRub: decimalToNumber(request.preliminaryEstimateRub),
    preliminaryEstimateStatus: request.preliminaryEstimateStatus,
    fileName: request.fileName,
    fileStorageKey: request.fileStorageKey,
    fileUrl: request.fileUrl,
    id: request.id,
    material: request.material,
    infillPercent: request.infillPercent,
    scalePercent: request.scalePercent,
    modelUnit: request.modelUnit,
    quantity: request.quantity,
    status: request.status,
    updatedAt: request.updatedAt.toISOString()
  };
}

export function mapAdminCustomOrderDetail(
  request: AdminCustomOrderDetailRecord
): AdminCustomOrderDetailDto {
  return {
    ...mapAdminCustomOrderListItem(request),
    comment: request.comment,
    linkedOrder: request.linkedOrder
  };
}

export async function getAdminCustomOrders(
  input: GetAdminCustomOrdersInput = {}
) {
  const requests = await prisma.customModelRequest.findMany({
    orderBy: {
      createdAt: "desc"
    },
    select: adminCustomOrderListSelect,
    where: input.status
      ? {
          status: input.status
        }
      : undefined
  });

  return requests.map(mapAdminCustomOrderListItem);
}

export async function findAdminCustomOrderById(id: string) {
  const request = await prisma.customModelRequest.findUnique({
    select: adminCustomOrderDetailSelect,
    where: {
      id
    }
  });

  return request ? mapAdminCustomOrderDetail(request) : null;
}

export async function getAdminCustomOrderById(id: string) {
  const request = await findAdminCustomOrderById(id);

  if (!request) {
    throw new NotFoundError("Custom request not found", { id });
  }

  return request;
}

export async function updateAdminCustomOrderStatus(
  id: string,
  status: CustomRequestStatus
) {
  await getAdminCustomOrderById(id);

  const request = await prisma.customModelRequest.update({
    data: {
      status
    },
    select: adminCustomOrderDetailSelect,
    where: {
      id
    }
  });

  return mapAdminCustomOrderDetail(request);
}

