"use client";

import { Plus, Minus } from "lucide-react";
import { useCart } from "./CartContext";

export default function AddToCartButton({ productId, color }: { productId: string; color: string }) {
  const { items, addItem, changeQty } = useCart();
  const qty = items[productId] ?? 0;

  if (qty === 0) {
    return (
      <button onClick={() => addItem(productId)}
        className="w-full text-xs py-1.5 rounded-md font-semibold flex items-center justify-center gap-1"
        style={{ backgroundColor: color, color: "#fff" }}>
        <Plus size={12} /> Thêm
      </button>
    );
  }
  return (
    <div className="flex items-center justify-center gap-2 text-xs">
      <button onClick={() => changeQty(productId, -1)} className="w-6 h-6 rounded border flex items-center justify-center"><Minus size={10} /></button>
      <span>{qty}</span>
      <button onClick={() => changeQty(productId, 1)} className="w-6 h-6 rounded border flex items-center justify-center"><Plus size={10} /></button>
    </div>
  );
}
