"use client";

import { Trash2 } from "lucide-react";
import { FruitImage } from "@/components/shop/fruit-image";
import { Quantity } from "@/components/shop/quantity";
import { Button } from "@/components/ui/button";
import { num, taka } from "@/lib/format";
import { useCart } from "@/store/cart";

export function CartLines({ lines }) {
  const { setQuantity, remove } = useCart.getState();
  return (
    <ul className="space-y-3 py-4">
      {lines.map((l) => (
        <li key={l.variantId} className="flex gap-3 rounded-xl border bg-card p-3 shadow-card">
          <FruitImage src={l.image} alt="" className="size-18 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex justify-between gap-2">
              <div>
                <p className="font-semibold">{l.name}</p>
                <p className="text-sm text-muted-foreground">{l.label}, {taka(l.price)}</p>
              </div>
              <p className="font-bold text-primary">{taka(l.price * l.quantity)}</p>
            </div>
            <div className="flex items-center justify-between">
              <Quantity value={l.quantity} max={Math.min(100, Math.max(1, l.stock))} onChange={(q) => setQuantity(l.variantId, q)} />
              <Button variant="ghost" size="icon-lg" className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove ${l.name}`} onClick={() => remove(l.variantId)}><Trash2 /></Button>
            </div>
            {l.quantity > l.stock && (
              <p className="text-sm text-destructive">
                {l.stock > 0 ? `Only ${num(l.stock)} left. Please reduce the quantity.` : "Out of stock. Please remove it."}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
