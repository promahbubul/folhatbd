"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CartLines } from "@/components/shop/cart-lines";
import { OrderForm } from "@/components/shop/order-form";
import { ShoppingBasket } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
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
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ShoppingBasket /></EmptyMedia>
          <EmptyTitle>Your cart is empty</EmptyTitle>
          <EmptyDescription>Add some fruit first, then come back here.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Link href="/products" className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>Browse fruits</Link></EmptyContent>
      </Empty>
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
