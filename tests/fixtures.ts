import type { AddCartItemInput } from "@/features/cart/cart.types";
import type { CreateOrderInput } from "@/features/orders/order.validation";

export const TEST_PRODUCT_ID = "11111111-1111-4111-8111-111111111111";

export function createCartInput(
  overrides: Partial<AddCartItemInput> = {}
): AddCartItemInput {
  return {
    image: "/test-product.svg",
    options: {
      color: "White",
      material: "PLA",
      size: "M"
    },
    price: 1200,
    productId: TEST_PRODUCT_ID,
    quantity: 1,
    slug: "test-product",
    title: "Test product",
    ...overrides
  };
}

export function createOrderInput(
  overrides: Partial<CreateOrderInput> = {}
): CreateOrderInput {
  return {
    address: "Test street 1",
    city: "Test city",
    comment: "Call before delivery",
    customerEmail: "client@example.com",
    customerName: "Test Client",
    customerPhone: "+79000000000",
    deliveryMethod: "COURIER",
    items: [
      {
        options: {
          color: "White",
          material: "PLA",
          size: "M"
        },
        productId: TEST_PRODUCT_ID,
        quantity: 2
      }
    ],
    paymentMethod: "BANK_TRANSFER",
    ...overrides
  };
}
