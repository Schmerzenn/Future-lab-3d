import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import {
  mapOrderToPrintMarginPayload,
  printMarginOrderSelect
} from "@/features/integrations/printmargin.mapper";
import { syncOrderWithPrintMargin } from "@/features/integrations/printmargin.sync";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { calculateCheckoutDelivery } from "./order.constants";
import type { CreateOrderInput, CreateOrderItemInput } from "./order.validation";

const orderSuccessSelect = {
  createdAt: true,
  id: true,
  orderNumber: true,
  status: true,
  total: true,
  items: {
    select: {
      quantity: true
    }
  }
} satisfies Prisma.OrderSelect;

type OrderSuccessRecord = Prisma.OrderGetPayload<{
  select: typeof orderSuccessSelect;
}>;

type ProductForOrder = Prisma.ProductGetPayload<{
  select: typeof productForOrderSelect;
}>;

export type CreateOrderDependencies = {
  createOrderRecord(args: Prisma.OrderCreateArgs): Promise<OrderSuccessRecord>;
  findProducts(args: Prisma.ProductFindManyArgs): Promise<ProductForOrder[]>;
  markOrderPrintMarginSyncFailure?(
    orderId: string,
    error: unknown
  ): Promise<unknown>;
  syncOrderWithPrintMargin(orderId: string): Promise<unknown>;
};

const productForOrderSelect = {
  colorOptions: true,
  id: true,
  isPublished: true,
  materialOptions: true,
  price: true,
  sizeOptions: true,
  slug: true,
  title: true
} satisfies Prisma.ProductSelect;

function buildOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const randomPart = randomUUID().slice(0, 8).toUpperCase();

  return `SP-${datePart}-${randomPart}`;
}

function assertProductOption(
  allowedValues: string[],
  selectedValue: string,
  field: string,
  productId: string
) {
  if (!allowedValues.includes(selectedValue)) {
    throw new BadRequestError("Product option is not available", {
      field,
      productId,
      selectedValue
    });
  }
}

function mapOrderItem(input: CreateOrderItemInput, product: ProductForOrder) {
  assertProductOption(
    product.materialOptions,
    input.options.material,
    "material",
    product.id
  );
  assertProductOption(product.colorOptions, input.options.color, "color", product.id);
  assertProductOption(product.sizeOptions, input.options.size, "size", product.id);

  const price = Number(product.price);

  return {
    color: input.options.color,
    lineTotal: price * input.quantity,
    material: input.options.material,
    priceSnapshot: price,
    productId: product.id,
    quantity: input.quantity,
    size: input.options.size,
    slugSnapshot: product.slug,
    titleSnapshot: product.title
  };
}

function mapOrderSuccess(order: OrderSuccessRecord) {
  return {
    createdAt: order.createdAt.toISOString(),
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    orderNumber: order.orderNumber,
    status: order.status,
    total: Number(order.total)
  };
}

function truncateOrderSyncError(value: string) {
  return value.length > 1000 ? `${value.slice(0, 997)}...` : value;
}

function getOrderSyncErrorMessage(error: unknown) {
  return truncateOrderSyncError(
    error instanceof Error ? error.message : "Unknown PrintMargin sync error."
  );
}

async function markOrderPrintMarginSyncFailure(
  orderId: string,
  error: unknown
) {
  return prisma.order.update({
    data: {
      crmExternalId: null,
      crmSyncError: getOrderSyncErrorMessage(error),
      crmSyncStatus: "FAILED"
    },
    where: {
      id: orderId
    }
  });
}

const defaultCreateOrderDependencies: CreateOrderDependencies = {
  createOrderRecord(args) {
    return prisma.order.create(args) as unknown as Promise<OrderSuccessRecord>;
  },
  findProducts(args) {
    return prisma.product.findMany(args) as unknown as Promise<ProductForOrder[]>;
  },
  markOrderPrintMarginSyncFailure,
  syncOrderWithPrintMargin
};

async function syncOrderWithoutBlockingCheckout(
  orderId: string,
  dependencies: CreateOrderDependencies
) {
  try {
    await dependencies.syncOrderWithPrintMargin(orderId);
  } catch (error) {
    const markFailure =
      dependencies.markOrderPrintMarginSyncFailure ??
      defaultCreateOrderDependencies.markOrderPrintMarginSyncFailure;

    if (!markFailure) {
      return;
    }

    try {
      await markFailure(orderId, error);
    } catch {
      // The checkout result must not expose CRM or CRM-status persistence errors.
    }
  }
}

export async function createOrder(
  input: CreateOrderInput,
  dependencies: CreateOrderDependencies = defaultCreateOrderDependencies,
  userId?: string
) {
  const productIds = Array.from(new Set(input.items.map((item) => item.productId)));
  const products = await dependencies.findProducts({
    select: productForOrderSelect,
    where: {
      id: {
        in: productIds
      },
      isPublished: true
    }
  });
  const productsById = new Map(products.map((product) => [product.id, product]));

  if (productsById.size !== productIds.length) {
    throw new BadRequestError("One or more cart products are unavailable", {
      field: "items"
    });
  }

  const orderItems = input.items.map((item) => {
    const product = productsById.get(item.productId);

    if (!product) {
      throw new BadRequestError("Product is unavailable", {
        productId: item.productId
      });
    }

    return mapOrderItem(item, product);
  });
  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryPrice = calculateCheckoutDelivery(
    subtotal,
    input.deliveryMethod
  );
  const total = subtotal + deliveryPrice;

  const order = await dependencies.createOrderRecord({
    data: {
      comment: input.comment,
      customerEmail: input.customerEmail,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      deliveryAddress: `${input.city}, ${input.address}`,
      deliveryMethod: input.deliveryMethod,
      deliveryPrice,
      orderNumber: buildOrderNumber(),
      paymentMethod: input.paymentMethod,
      paymentStatus:
        input.paymentMethod === "AGREEMENT_AFTER_REVIEW" ? "NOT_REQUIRED" : "PENDING",
      subtotal,
      total,
      userId,
      items: {
        create: orderItems.map((item) => ({
          color: item.color,
          customOptions: {
            color: item.color,
            material: item.material,
            size: item.size
          },
          material: item.material,
          priceSnapshot: item.priceSnapshot,
          productId: item.productId,
          quantity: item.quantity,
          size: item.size,
          slugSnapshot: item.slugSnapshot,
          titleSnapshot: item.titleSnapshot
        }))
      }
    },
    select: orderSuccessSelect
  });
  await syncOrderWithoutBlockingCheckout(order.id, dependencies);

  return mapOrderSuccess(order);
}

export async function getOrderSuccessByNumber(orderNumber: string) {
  if (!/^SP-\d{8}-[0-9A-F]{8}$/.test(orderNumber)) {
    throw new NotFoundError("Order not found", { orderNumber });
  }

  const order = await prisma.order.findUnique({
    select: orderSuccessSelect,
    where: {
      orderNumber
    }
  });

  if (!order) {
    throw new NotFoundError("Order not found", { orderNumber });
  }

  return mapOrderSuccess(order);
}

export async function getOrderPrintMarginPayload(orderId: string) {
  const order = await prisma.order.findUnique({
    select: printMarginOrderSelect,
    where: {
      id: orderId
    }
  });

  if (!order) {
    throw new NotFoundError("Order not found", { orderId });
  }

  return mapOrderToPrintMarginPayload(order);
}
