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
    <ul className="divide-y">
      {lines.map((l) => (
        <li key={l.variantId} className="flex gap-3 py-3">
          <FruitImage src={l.image} alt="" className="size-16 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex justify-between gap-2">
              <div>
                <p className="font-medium">{l.name}</p>
                <p className="text-sm text-muted-foreground">{l.label}, {taka(l.price)}</p>
              </div>
              <p className="font-semibold">{taka(l.price * l.quantity)}</p>
            </div>
            <div className="flex items-center justify-between">
              <Quantity value={l.quantity} max={Math.min(100, Math.max(1, l.stock))} onChange={(q) => setQuantity(l.variantId, q)} />
              <Button variant="ghost" size="icon-lg" aria-label={`Remove ${l.name}`} onClick={() => remove(l.variantId)}><Trash2 /></Button>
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
