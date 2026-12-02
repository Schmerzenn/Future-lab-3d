import type { Prisma } from "@prisma/client";
import { isIP } from "node:net";
import { signedModelDownloadPath } from "@/features/uploads/private-model.storage";
import {
  PRINTMARGIN_CONTRACT_VERSION,
  PRINTMARGIN_SOURCE_SYSTEM,
  type PrintMarginCustomRequestPayload,
  type PrintMarginMoneyPayload,
  type PrintMarginOrderPayload
} from "./printmargin.types";

export const printMarginOrderSelect = {
  comment: true,
  createdAt: true,
  customerEmail: true,
  customerName: true,
  customerPhone: true,
  deliveryAddress: true,
  deliveryMethod: true,
  deliveryPrice: true,
  id: true,
  items: {
    orderBy: {
      createdAt: "asc"
    },
    select: {
      color: true,
      customOptions: true,
      material: true,
      priceSnapshot: true,
      productId: true,
      quantity: true,
      size: true,
      slugSnapshot: true,
      titleSnapshot: true
    }
  },
  orderNumber: true,
  paymentMethod: true,
  paymentStatus: true,
  status: true,
  subtotal: true,
  total: true,
  updatedAt: true
} satisfies Prisma.OrderSelect;

export const printMarginCustomRequestSelect = {
  color: true,
  comment: true,
  createdAt: true,
  customerEmail: true,
  customerName: true,
  customerPhone: true,
  estimatedPrice: true,
  fileName: true,
  fileStorageKey: true,
  fileUrl: true,
  id: true,
  linkedOrder: {
    select: {
      id: true,
      orderNumber: true,
      status: true
    }
  },
  material: true,
  infillPercent: true,
  scalePercent: true,
  modelUnit: true,
  quantity: true,
  status: true,
  updatedAt: true
} satisfies Prisma.CustomModelRequestSelect;

export type PrintMarginOrderRecord = Prisma.OrderGetPayload<{
  select: typeof printMarginOrderSelect;
}>;

export type PrintMarginCustomRequestRecord =
  Prisma.CustomModelRequestGetPayload<{
    select: typeof printMarginCustomRequestSelect;
  }>;

function money(amount: Prisma.Decimal | number): PrintMarginMoneyPayload {
  return {
    amount: Number(amount),
    currency: "RUB"
  };
}

function lineTotal(price: Prisma.Decimal, quantity: number) {
  return money(Number(price) * quantity);
}

function nullableText(value: string | null) {
  const trimmed = value?.trim();

  return trimmed ? trimmed : null;
}

function blankText(value: string | null | undefined) {
  return value?.trim() ?? "";
}

function customOptionsObject(value: Prisma.JsonValue | null): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function linkedOrderReference(
  value: PrintMarginCustomRequestRecord["linkedOrder"]
) {
  if (!value) {
    return null;
  }

  return value.orderNumber || value.id;
}

function normalizeBaseUrl(value: string | undefined) {
  return value?.trim().replace(/\/+$/, "") || null;
}

function isPublicHttpsAddress(url: URL) {
  const host = url.hostname.replace(/\.$/, "").toLowerCase();
  return url.protocol === "https:" && !url.username && !url.password &&
    !url.search && !url.hash && host.includes(".") && isIP(host) === 0 &&
    !["localhost", "local", "internal", "test", "invalid"].some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

function getShopPublicUrl() {
  if (process.env.PRINTMARGIN_INTEGRATION_MODE === "live" && !normalizeBaseUrl(process.env.SHOP_PUBLIC_URL)) {
    throw new Error("Live PrintMargin requires an explicit public HTTPS SHOP_PUBLIC_URL");
  }
  const url = (
    normalizeBaseUrl(process.env.SHOP_PUBLIC_URL) ??
    normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL) ??
    "http://localhost:3000"
  );
  if (process.env.PRINTMARGIN_INTEGRATION_MODE === "live") {
    const parsed = new URL(url);
    if (!isPublicHttpsAddress(parsed) || parsed.pathname !== "/") {
      throw new Error("Live PrintMargin requires a public HTTPS SHOP_PUBLIC_URL");
    }
  }
  return url;
}

function resolveCustomRequestFileUrl(value: string | null, requestId: string, storageKey: string | null) {
  if (storageKey) {
    const path = process.env.PRINTMARGIN_INTEGRATION_MODE === "live"
      ? signedModelDownloadPath(requestId)
      : `/api/admin/custom-orders/${encodeURIComponent(requestId)}/model`;
    return `${getShopPublicUrl()}${path}`;
  }
  const fileUrl = nullableText(value);

  if (!fileUrl) {
    throw new Error(
      "Custom request cannot be sent to PrintMargin without model file or external file URL."
    );
  }

  if (/^https?:\/\//i.test(fileUrl)) {
    if (process.env.PRINTMARGIN_INTEGRATION_MODE === "live") {
      const parsed = new URL(fileUrl);
      if (!isPublicHttpsAddress(parsed) ||
          parsed.pathname.startsWith("/api/admin/")) {
        throw new Error("Live PrintMargin model URL must be public HTTPS without admin authentication");
      }
    }
    return fileUrl;
  }

  const filePath = fileUrl.startsWith("/") ? fileUrl : `/${fileUrl}`;
  if (process.env.PRINTMARGIN_INTEGRATION_MODE === "live" && filePath.startsWith("/api/admin/")) {
    throw new Error("Live PrintMargin model URL must not require admin authentication");
  }

  return `${getShopPublicUrl()}${filePath}`;
}

export function mapOrderToPrintMarginPayload(
  order: PrintMarginOrderRecord
): PrintMarginOrderPayload {
  return {
    contractVersion: PRINTMARGIN_CONTRACT_VERSION,
    createdAt: order.createdAt.toISOString(),
    customer: {
      email: order.customerEmail,
      name: order.customerName,
      phone: order.customerPhone
    },
    delivery: {
      address: blankText(order.deliveryAddress),
      method: order.deliveryMethod,
      price: money(order.deliveryPrice)
    },
    entityType: "order",
    id: order.id,
    items: order.items.map((item) => ({
      color: blankText(item.color),
      customOptions: customOptionsObject(item.customOptions),
      lineTotal: lineTotal(item.priceSnapshot, item.quantity),
      material: blankText(item.material),
      price: money(item.priceSnapshot),
      productId: item.productId,
      quantity: item.quantity,
      size: blankText(item.size),
      sku: item.slugSnapshot,
      title: item.titleSnapshot
    })),
    notes: blankText(order.comment),
    orderNumber: order.orderNumber,
    payment: {
      method: order.paymentMethod,
      status: order.paymentStatus
    },
    sourceSystem: PRINTMARGIN_SOURCE_SYSTEM,
    status: order.status,
    totals: {
      grandTotal: money(order.total),
      subtotal: money(order.subtotal)
    },
    updatedAt: order.updatedAt.toISOString()
  };
}

export function mapCustomRequestToPrintMarginPayload(
  request: PrintMarginCustomRequestRecord
): PrintMarginCustomRequestPayload {
  const fileUrl = resolveCustomRequestFileUrl(request.fileUrl, request.id, request.fileStorageKey);
  const settingsDescription = request.infillPercent != null && request.scalePercent != null
    ? `[print_settings]\ninfillPercent=${request.infillPercent}\nscalePercent=${request.scalePercent}\nmodelUnit=${request.modelUnit ?? "mm"}\n[/print_settings]`
    : "";
  const comment = [blankText(request.comment), settingsDescription].filter(Boolean).join("\n\n");

  return {
    color: blankText(request.color),
    comment,
    contractVersion: PRINTMARGIN_CONTRACT_VERSION,
    createdAt: request.createdAt.toISOString(),
    customer: {
      email: request.customerEmail,
      name: request.customerName,
      phone: request.customerPhone
    },
    entityType: "custom_request",
    estimatedPrice: request.estimatedPrice ? money(request.estimatedPrice) : null,
    file: {
      name: blankText(request.fileName),
      url: fileUrl
    },
    id: request.id,
    linkedOrder: linkedOrderReference(request.linkedOrder),
    material: blankText(request.material),
    quantity: request.quantity,
    sourceSystem: PRINTMARGIN_SOURCE_SYSTEM,
    status: request.status,
    updatedAt: request.updatedAt.toISOString()
  };
}
