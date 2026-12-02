"use client";

import { useSyncExternalStore } from "react";
import type { AddCartItemInput, CartState } from "./cart.types";
import {
  addItemToCart,
  buildCartState,
  updateCartItemQuantity as updateQuantity
} from "./cart.utils";

const CART_STORAGE_KEY = "schmerzenn-print-cart-v1";
const emptyCartState = buildCartState();

let cartState = emptyCartState;
let isHydrated = false;
const listeners = new Set<() => void>();

function isCartState(value: unknown): value is CartState {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as CartState).items)
  );
}

function loadStateFromStorage() {
  if (typeof window === "undefined") {
    return emptyCartState;
  }

  try {
    const rawValue = window.localStorage.getItem(CART_STORAGE_KEY);

    if (!rawValue) {
      return emptyCartState;
    }

    const parsedValue: unknown = JSON.parse(rawValue);

    if (!isCartState(parsedValue)) {
      return emptyCartState;
    }

    return buildCartState(parsedValue.items);
  } catch {
    return emptyCartState;
  }
}

function saveStateToStorage(state: CartState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
}

function ensureHydrated() {
  if (isHydrated || typeof window === "undefined") {
    return;
  }

  cartState = loadStateFromStorage();
  isHydrated = true;
}

function emitChange() {
  listeners.forEach((listener) => listener());
}

function setCartItems(items: CartState["items"]) {
  ensureHydrated();
  cartState = buildCartState(items);
  saveStateToStorage(cartState);
  emitChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  ensureHydrated();

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  ensureHydrated();

  return cartState;
}

function getServerSnapshot() {
  return emptyCartState;
}

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function addCartItem(input: AddCartItemInput) {
  ensureHydrated();
  setCartItems(addItemToCart(cartState.items, input));
}

export function removeCartItem(itemId: string) {
  ensureHydrated();
  setCartItems(cartState.items.filter((item) => item.id !== itemId));
}

export function updateCartItemQuantity(itemId: string, quantity: number) {
  ensureHydrated();
  setCartItems(updateQuantity(cartState.items, itemId, quantity));
}

export function clearCart() {
  ensureHydrated();
  setCartItems([]);
}
