import {
  CHECKOUT_DELIVERY_METHODS,
  CHECKOUT_PAYMENT_METHODS,
  type CheckoutDeliveryMethod,
  type CheckoutPaymentMethod
} from "./order.constants";
import { BadRequestError } from "@/lib/errors";
import {
  UUID_PATTERN,
  assertAllowedString,
  normalizeEmail,
  readIntegerFromValue,
  readOptionalString,
  readRecord,
  readString
} from "@/lib/validation";

type OrderItemOptionsInput = {
  color: string;
  material: string;
  size: string;
};

export type CreateOrderItemInput = {
  options: OrderItemOptionsInput;
  productId: string;
  quantity: number;
};

export type CreateOrderInput = {
  address: string;
  city: string;
  comment?: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: CheckoutDeliveryMethod;
  items: CreateOrderItemInput[];
  paymentMethod: CheckoutPaymentMethod;
};

const DELIVERY_METHOD_VALUES = new Set(
  CHECKOUT_DELIVERY_METHODS.map((method) => method.value)
);
const PAYMENT_METHOD_VALUES = new Set(
  CHECKOUT_PAYMENT_METHODS.map((method) => method.value)
);

function readDeliveryMethod(value: string | undefined) {
  return assertAllowedString(
    value ?? "",
    DELIVERY_METHOD_VALUES,
    "deliveryMethod",
    "deliveryMethod is unsupported"
  ) as CheckoutDeliveryMethod;
}

function readPaymentMethod(value: string | undefined) {
  return assertAllowedString(
    value ?? "",
    PAYMENT_METHOD_VALUES,
    "paymentMethod",
    "paymentMethod is unsupported"
  ) as CheckoutPaymentMethod;
}

function readOrderItem(value: unknown, index: number): CreateOrderItemInput {
  const item = readRecord(value, `items[${index}]`);
  const productId = readString(item, "productId", {
    max: 80
  });

  if (!UUID_PATTERN.test(productId)) {
    throw new BadRequestError("productId has invalid format", {
      field: `items[${index}].productId`
    });
  }

  const options = readRecord(item.options, `items[${index}].options`);

  return {
    options: {
      color: readString(options, "color", {
        max: 80,
        min: 1
      }),
      material: readString(options, "material", {
        max: 80,
        min: 1
      }),
      size: readString(options, "size", {
        max: 80,
        min: 1
      })
    },
    productId,
    quantity: readIntegerFromValue(item.quantity, `items[${index}].quantity`, {
      max: 99,
      min: 1
    })
  };
}

function readItems(value: unknown): CreateOrderItemInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new BadRequestError("items must contain at least one product", {
      field: "items"
    });
  }

  if (value.length > 40) {
    throw new BadRequestError("items must contain 40 products or fewer", {
      field: "items"
    });
  }

  return value.map(readOrderItem);
}

export function parseCreateOrderPayload(payload: unknown): CreateOrderInput {
  const record = readRecord(payload, "body");
  const customerEmail = readString(record, "customerEmail", {
    max: 120,
    min: 5
  });

  return {
    address: readString(record, "address", {
      max: 200,
      min: 5
    }),
    city: readString(record, "city", {
      max: 80,
      min: 2
    }),
    comment: readOptionalString(record, "comment", {
      max: 500
    }) ?? undefined,
    customerEmail: normalizeEmail(customerEmail, "customerEmail"),
    customerName: readString(record, "customerName", {
      max: 80,
      min: 2
    }),
    customerPhone: readString(record, "customerPhone", {
      max: 30,
      min: 7
    }),
    deliveryMethod: readDeliveryMethod(
      readString(record, "deliveryMethod", {
        max: 40
      })
    ),
    items: readItems(record.items),
    paymentMethod: readPaymentMethod(
      readString(record, "paymentMethod", {
        max: 40
      })
    )
  };
}
