"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAddToCart } from "@/components/shop/add-button";
import { FruitImage } from "@/components/shop/fruit-image";
import { Price } from "@/components/shop/price";
import { Quantity } from "@/components/shop/quantity";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { num, taka } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Gallery({ product }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="space-y-3">
      <FruitImage priority src={product.images[index]?.url} alt={product.name} className="w-full rounded" />
      {product.images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1">
          {product.images.map((img, i) => (
            <button key={img.url} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === index} onClick={() => setIndex(i)} className={cn("shrink-0 overflow-hidden rounded ring-2", i === index ? "ring-primary" : "ring-transparent")}>
              <FruitImage src={img.url} alt="" className="size-16" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PurchasePanel({ product }) {
  const router = useRouter();
  const add = useAddToCart();
  const [variantId, setVariantId] = useState((product.variants.find((v) => v.stock > 0) ?? product.variants[0]).id);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const soldOut = variant.stock < 1;

  return (
    <div className="space-y-5">
      <Price variant={variant} className="text-3xl" />
      <RadioGroup aria-label="Choose a weight" value={variantId} onValueChange={(id) => { setVariantId(id); setQuantity(1); }}>
        {product.variants.map((v) => (
          <FieldLabel key={v.id} htmlFor={`v-${v.id}`} className={cn("flex w-full cursor-pointer items-center gap-3 rounded border bg-card p-3 text-base", v.id === variant.id && "border-primary bg-secondary")}>
            <RadioGroupItem id={`v-${v.id}`} value={v.id} disabled={v.stock < 1} />
            <span>{v.label}</span>
            <span className="ml-auto font-semibold">{v.stock < 1 ? "Out of stock" : taka(v.price)}</span>
          </FieldLabel>
        ))}
      </RadioGroup>
      <div className="flex items-center gap-4">
        <span className="font-medium">Quantity</span>
        <Quantity value={quantity} onChange={setQuantity} max={Math.min(100, variant.stock)} />
        {!soldOut && variant.stock <= 5 && <span className="text-sm text-destructive">Only {num(variant.stock)} left</span>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" variant="outline" className="h-12 text-base" disabled={soldOut} onClick={() => add(product, variant, quantity)}>Add to cart</Button>
        <Button size="lg" className="h-12 text-base" disabled={soldOut} onClick={() => { add(product, variant, quantity, { openCart: false }); router.push("/checkout"); }}>Buy now</Button>
      </div>
      <p className="text-sm text-muted-foreground">Cash on delivery.</p>
    </div>
  );
}
