export type CartItemOptions = {
  color: string;
  material: string;
  size: string;
};

export type CartItem = {
  id: string;
  image: string;
  options: CartItemOptions;
  price: number;
  productId: string;
  quantity: number;
  slug: string;
  title: string;
};

export type CartTotals = {
  deliveryEstimate: number;
  subtotal: number;
  total: number;
  totalQuantity: number;
};

export type CartState = CartTotals & {
  items: CartItem[];
};

export type AddCartItemInput = {
  image: string;
  options: CartItemOptions;
  price: number;
  productId: string;
  quantity: number;
  slug: string;
  title: string;
};
