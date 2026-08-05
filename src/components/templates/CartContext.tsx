"use client";

import { createContext, useContext, useState, useMemo } from "react";
import type { Product } from "./SiteTemplates";

type CartState = Record<string, number>; // productId -> qty

type CartContextValue = {
  items: CartState;
  products: Product[];
  addItem: (productId: string) => void;
  changeQty: (productId: string, delta: number) => void;
  clearCart: () => void;
  totalQty: number;
  totalAmount: number;
  isOpen: boolean;
  setOpen: (v: boolean) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const [items, setItems] = useState<CartState>({});
  const [isOpen, setOpen] = useState(false);

  function addItem(productId: string) {
    setItems((c) => ({ ...c, [productId]: (c[productId] ?? 0) + 1 }));
    setOpen(true);
  }

  function changeQty(productId: string, delta: number) {
    setItems((c) => {
      const next = { ...c, [productId]: Math.max(0, (c[productId] ?? 0) + delta) };
      if (next[productId] === 0) delete next[productId];
      return next;
    });
  }

  function clearCart() {
    setItems({});
  }

  const { totalQty, totalAmount } = useMemo(() => {
    let qty = 0, amount = 0;
    for (const [id, q] of Object.entries(items)) {
      qty += q;
      amount += (products.find((p) => p.id === id)?.price ?? 0) * q;
    }
    return { totalQty: qty, totalAmount: amount };
  }, [items, products]);

  return (
    <CartContext.Provider value={{ items, products, addItem, changeQty, clearCart, totalQty, totalAmount, isOpen, setOpen }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart phải dùng trong CartProvider");
  return ctx;
}
