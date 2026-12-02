import type {
  AddCartItemInput,
  CartItem,
  CartItemOptions,
  CartState,
  CartTotals
} from "./cart.types";

const DELIVERY_ESTIMATE = 350;
const FREE_DELIVERY_FROM = 5000;

export function buildCartItemId(productId: string, options: CartItemOptions) {
  return [
    productId,
    options.material.trim().toLowerCase(),
    options.color.trim().toLowerCase(),
    options.size.trim().toLowerCase()
  ].join("__");
}

export function normalizeQuantity(quantity: number) {
  return Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
}

export function createCartItem(input: AddCartItemInput): CartItem {
  const quantity = normalizeQuantity(input.quantity);

  return {
    id: buildCartItemId(input.productId, input.options),
    image: input.image,
    options: input.options,
    price: input.price,
    productId: input.productId,
    quantity,
    slug: input.slug,
    title: input.title
  };
}

export function calculateCartTotals(items: CartItem[]): CartTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryEstimate =
    subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_ESTIMATE;

  return {
    deliveryEstimate,
    subtotal,
    total: subtotal + deliveryEstimate,
    totalQuantity
  };
}

export function buildCartState(items: CartItem[] = []): CartState {
  return {
    items,
    ...calculateCartTotals(items)
  };
}

export function addItemToCart(
  currentItems: CartItem[],
  input: AddCartItemInput
) {
  const nextItem = createCartItem(input);
  const existingItem = currentItems.find((item) => item.id === nextItem.id);

  if (!existingItem) {
    return [...currentItems, nextItem];
  }

  return currentItems.map((item) =>
    item.id === nextItem.id
      ? { ...item, quantity: item.quantity + nextItem.quantity }
      : item
  );
}

export function updateCartItemQuantity(
  currentItems: CartItem[],
  itemId: string,
  quantity: number
) {
  if (quantity < 1) {
    return currentItems.filter((item) => item.id !== itemId);
  }

  return currentItems.map((item) =>
    item.id === itemId ? { ...item, quantity: normalizeQuantity(quantity) } : item
  );
}
