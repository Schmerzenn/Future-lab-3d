import type {
  CrmSyncStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors";

const adminOrderListSelect = {
  createdAt: true,
  crmExternalId: true,
  crmSyncError: true,
  crmSyncStatus: true,
  customerEmail: true,
  customerName: true,
  customerPhone: true,
  deliveryAddress: true,
  deliveryMethod: true,
  deliveryPrice: true,
  id: true,
  items: {
    select: {
      quantity: true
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

const adminOrderDetailSelect = {
  ...adminOrderListSelect,
  comment: true,
  items: {
    orderBy: {
      createdAt: "asc"
    },
    select: {
      color: true,
      customOptions: true,
      id: true,
      material: true,
      priceSnapshot: true,
      product: {
        select: {
          id: true,
          mainImage: true,
          slug: true,
          title: true
        }
      },
      productId: true,
      quantity: true,
      size: true,
      slugSnapshot: true,
      titleSnapshot: true
    }
  },
  user: {
    select: {
      email: true,
      name: true
    }
  }
} satisfies Prisma.OrderSelect;

type AdminOrderListRecord = Prisma.OrderGetPayload<{
  select: typeof adminOrderListSelect;
}>;

type AdminOrderDetailRecord = Prisma.OrderGetPayload<{
  select: typeof adminOrderDetailSelect;
}>;

export type AdminOrderListItemDto = {
  createdAt: string;
  crmExternalId: string | null;
  crmSyncError: string | null;
  crmSyncStatus: CrmSyncStatus;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string | null;
  deliveryMethod: string;
  deliveryPrice: number;
  id: string;
  itemCount: number;
  orderNumber: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  subtotal: number;
  total: number;
  updatedAt: string;
};

export type AdminOrderDetailItemDto = {
  color: string | null;
  customOptions: Prisma.JsonValue;
  id: string;
  lineTotal: number;
  material: string | null;
  priceSnapshot: number;
  product: {
    id: string;
    mainImage: string;
    slug: string;
    title: string;
  };
  productId: string;
  quantity: number;
  size: string | null;
  slugSnapshot: string;
  titleSnapshot: string;
};

export type AdminOrderDetailDto = AdminOrderListItemDto & {
  comment: string | null;
  items: AdminOrderDetailItemDto[];
  user: {
    email: string | null;
    name: string | null;
  } | null;
};

type GetAdminOrdersInput = {
  status?: OrderStatus;
};

function getAdminOrderStatusFilter(status: OrderStatus) {
  if (status === "COMPLETED") {
    return {
      in: ["COMPLETED", "READY"] satisfies OrderStatus[]
    };
  }

  return status;
}

function getOrderItemCount(order: AdminOrderListRecord) {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

function mapAdminOrderListItem(
  order: AdminOrderListRecord
): AdminOrderListItemDto {
  return {
    createdAt: order.createdAt.toISOString(),
    crmExternalId: order.crmExternalId,
    crmSyncError: order.crmSyncError,
    crmSyncStatus: order.crmSyncStatus,
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    deliveryMethod: order.deliveryMethod,
    deliveryPrice: Number(order.deliveryPrice),
    id: order.id,
    itemCount: getOrderItemCount(order),
    orderNumber: order.orderNumber,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    status: order.status,
    subtotal: Number(order.subtotal),
    total: Number(order.total),
    updatedAt: order.updatedAt.toISOString()
  };
}

function mapAdminOrderDetail(order: AdminOrderDetailRecord): AdminOrderDetailDto {
  return {
    ...mapAdminOrderListItem(order),
    comment: order.comment,
    items: order.items.map((item) => {
      const priceSnapshot = Number(item.priceSnapshot);

      return {
        color: item.color,
        customOptions: item.customOptions,
        id: item.id,
        lineTotal: priceSnapshot * item.quantity,
        material: item.material,
        priceSnapshot,
        product: item.product,
        productId: item.productId,
        quantity: item.quantity,
        size: item.size,
        slugSnapshot: item.slugSnapshot,
        titleSnapshot: item.titleSnapshot
      };
    }),
    user: order.user
  };
}

export async function getAdminOrders(input: GetAdminOrdersInput = {}) {
  const orders = await prisma.order.findMany({
    orderBy: {
      createdAt: "desc"
    },
    select: adminOrderListSelect,
    where: input.status
      ? {
          status: getAdminOrderStatusFilter(input.status)
        }
      : undefined
  });

  return orders.map(mapAdminOrderListItem);
}

export async function findAdminOrderById(id: string) {
  const order = await prisma.order.findUnique({
    select: adminOrderDetailSelect,
    where: {
      id
    }
  });

  return order ? mapAdminOrderDetail(order) : null;
}

export async function getAdminOrderById(id: string) {
  const order = await findAdminOrderById(id);

  if (!order) {
    throw new NotFoundError("Order not found", { id });
  }

  return order;
}

export async function updateAdminOrderStatus(id: string, status: OrderStatus) {
  await getAdminOrderById(id);

  const order = await prisma.order.update({
    data: {
      status
    },
    select: adminOrderDetailSelect,
    where: {
      id
    }
  });

  return mapAdminOrderDetail(order);
}

export async function cancelAdminOrder(id: string) {
  return updateAdminOrderStatus(id, "CANCELLED");
}
