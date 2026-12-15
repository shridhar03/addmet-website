"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Browser cart. Prices stored here are for DISPLAY only — the server
 * re-reads every price from the database when the order is created.
 */
export type CartItem = {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  variantName: string | null;
  image: string | null;
  unitPricePaise: number;
  gstRate: number;
  shippingPaise: number;
  quantity: number;
};

type Ctx = {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  setQty: (productId: string, variantId: string | null, qty: number) => void;
  remove: (productId: string, variantId: string | null) => void;
  clear: () => void;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "addmet.cart.v1";
const same = (a: CartItem, p: string, v: string | null) => a.productId === p && a.variantId === v;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch { /* storage unavailable */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items, ready]);

  const add = useCallback<Ctx["add"]>((item, qty = 1) => {
    setItems((cur) => {
      const found = cur.find((c) => same(c, item.productId, item.variantId));
      if (found) return cur.map((c) => (c === found ? { ...c, ...item, quantity: Math.min(999, c.quantity + qty) } : c));
      return [...cur, { ...item, quantity: Math.min(999, qty) }];
    });
  }, []);
  const setQty = useCallback<Ctx["setQty"]>((p, v, qty) => {
    setItems((cur) => cur.map((c) => (same(c, p, v) ? { ...c, quantity: Math.max(1, Math.min(999, qty)) } : c)));
  }, []);
  const remove = useCallback<Ctx["remove"]>((p, v) => setItems((cur) => cur.filter((c) => !same(c, p, v))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ready, count: items.reduce((n, i) => n + i.quantity, 0), add, setQty, remove, clear }),
    [items, ready, add, setQty, remove, clear],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
