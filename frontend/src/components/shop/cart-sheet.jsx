"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { CartLines } from "@/components/shop/cart-lines";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { num, taka } from "@/lib/format";
import { useCart, useCartLines } from "@/store/cart";

export function CartSheet({ settings }) {
  const { open, setOpen } = useCart();
  const { lines, count, subtotal, hasProblem } = useCartLines();
  const close = () => setOpen(false);
  const toFree = settings.freeInsideDhaka ? settings.freeInsideDhaka - subtotal : null;
  return (
    <>
      <Button size="lg" className="h-10 px-3" onClick={() => setOpen(true)} aria-label={`Open cart, ${num(count)} items`}>
        <ShoppingBasket /> <span className="tabular-nums">{num(count)}</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="gap-0 data-[side=right]:w-[92%]">
          <SheetHeader>
            <SheetTitle className="text-lg">Your cart</SheetTitle>
            <SheetDescription>{count ? `${num(count)} ${count === 1 ? "item" : "items"}` : "Your cart is empty"}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4">
            {count ? <CartLines lines={lines} /> : (
              <Link href="/products" onClick={close} className={buttonVariants({ size: "lg", variant: "secondary", className: "h-11 w-full" })}>Browse fruits</Link>
            )}
          </div>
          {count > 0 && (
            <SheetFooter className="border-t">
              <p className="flex justify-between text-base font-semibold"><span>Subtotal</span><span>{taka(subtotal)}</span></p>
              <p className="text-sm text-muted-foreground">{toFree === null ? "Delivery is added at checkout." : toFree > 0 ? `Add ${taka(toFree)} more for free delivery in Dhaka.` : "You get free delivery in Dhaka."}</p>
              {hasProblem ? (
                <Button size="lg" className="h-12" disabled>Fix the stock issue first</Button>
              ) : (
                <Link href="/checkout" onClick={close} className={buttonVariants({ size: "lg", className: "h-12 text-base" })}>Checkout</Link>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
