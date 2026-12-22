"use client";

import { useState } from "react";
import { Quantity } from "@/components/shop/quantity";
import { FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { num, taka } from "@/lib/format";
import { cn } from "@/lib/utils";

// ওজন ও পরিমাণ বাছাই, ফলের পেজ ও অ্যাডের পেজ দুই জায়গাতেই লাগে
export function usePack(product) {
  const [variantId, setVariantId] = useState((product.variants.find((v) => v.stock > 0) ?? product.variants[0]).id);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  return { variant, quantity, setQuantity, soldOut: variant.stock < 1, choose: (id) => { setVariantId(id); setQuantity(1); } };
}

export function PackPicker({ product, pack: { variant, quantity, setQuantity, soldOut, choose } }) {
  return (
    <>
      <RadioGroup aria-label="Choose a weight" value={variant.id} onValueChange={choose}>
        {product.variants.map((v) => (
          <FieldLabel key={v.id} htmlFor={`v-${v.id}`} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg border bg-card p-3.5 text-base transition-colors hover:border-primary/40", v.id === variant.id && "border-primary bg-secondary ring-1 ring-primary")}>
            <RadioGroupItem id={`v-${v.id}`} value={v.id} disabled={v.stock < 1} />
            <span>{v.label}</span>
            <span className="ml-auto font-bold">{v.stock < 1 ? "Out of stock" : taka(v.price)}</span>
          </FieldLabel>
        ))}
      </RadioGroup>
      <div className="flex items-center gap-4">
        <span className="font-medium">Quantity</span>
        <Quantity value={quantity} onChange={setQuantity} max={Math.min(100, variant.stock)} />
        {!soldOut && variant.stock <= 5 && <span className="text-sm text-destructive">Only {num(variant.stock)} left</span>}
      </div>
    </>
  );
}
