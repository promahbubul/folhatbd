"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CartLines } from "@/components/shop/cart-lines";
import { OrderForm } from "@/components/shop/order-form";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { track } from "@/lib/tracking";
import { useCart, useCartLines } from "@/store/cart";

export function CheckoutForm({ settings, areas, methods }) {
  const { hydrated, lines, count, subtotal, hasProblem } = useCartLines();
  const [placed, setPlaced] = useState(false);

  const started = useRef(false);
  useEffect(() => {
    if (!count || started.current) return;
    started.current = true;
    track("InitiateCheckout", { value: subtotal, currency: "BDT", num_items: count });
  }, [count, subtotal]);

  if (!hydrated || placed) return <Skeleton className="h-96 w-full" />;
  if (!count)
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Your cart is empty. Add some fruit first.</p>
        <Link href="/products" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>Browse fruits</Link>
      </div>
    );
  return (
    <OrderForm
      settings={settings}
      areas={areas}
      methods={methods}
      lines={lines}
      subtotal={subtotal}
      hasProblem={hasProblem}
      summary={<CartLines lines={lines} />}
      onPlaced={() => { setPlaced(true); useCart.getState().clear(); }}
    />
  );
}
