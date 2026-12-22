"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { track } from "@/lib/tracking";
import { toCartItem, useCart } from "@/store/cart";

export function useAddToCart() {
  const { add, setOpen } = useCart.getState();
  return (product, variant, quantity = 1, { openCart = true } = {}) => {
    add(toCartItem(product, variant), quantity);
    track("AddToCart", {
      content_ids: [String(variant.id)],
      content_name: product.name,
      content_type: "product",
      value: variant.price * quantity,
      currency: "BDT",
    });
    if (openCart) setOpen(true);
  };
}

export const askLink = (product) => `/custom-order?fruit=${encodeURIComponent(product.name)}`;

export function AddButton({ product, variant }) {
  const add = useAddToCart();
  if (!variant.price) return <Link href={askLink(product)} className={buttonVariants({ variant: "outline", size: "lg", className: "relative z-10 h-10 w-full" })}>Ask for price</Link>;
  const soldOut = variant.stock < 1;
  return (
    <Button variant="outline" size="lg" className="relative z-10 h-10 w-full border-primary/40 font-semibold text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground" disabled={soldOut} onClick={() => add(product, variant)}>
      {soldOut ? "Out of stock" : <><ShoppingBasket /> Add to cart</>}
    </Button>
  );
}
