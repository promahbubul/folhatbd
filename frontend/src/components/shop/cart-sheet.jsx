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
      <Button size="lg" className="h-10 rounded-full px-3.5 shadow-xs" onClick={() => setOpen(true)} aria-label={`Open cart, ${num(count)} items`}>
        <ShoppingBasket /> <span className="hidden sm:inline">Cart</span> <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-foreground px-1 text-xs font-bold text-primary tabular-nums">{num(count)}</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="gap-0 bg-background data-[side=right]:w-[92%]">
          <SheetHeader className="border-b bg-card">
            <SheetTitle className="text-lg">Your cart</SheetTitle>
            <SheetDescription>{count ? `${num(count)} ${count === 1 ? "item" : "items"}` : "Your cart is empty"}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4">
            {count ? <CartLines lines={lines} /> : (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary"><ShoppingBasket className="size-7" /></span>
                <p className="text-muted-foreground">Nothing here yet.</p>
                <Link href="/products" onClick={close} className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>Browse fruits</Link>
              </div>
            )}
          </div>
          {count > 0 && (
            <SheetFooter className="border-t bg-card shadow-lift">
              <p className="flex justify-between text-lg font-bold"><span>Subtotal</span><span>{taka(subtotal)}</span></p>
              {toFree !== null && toFree > 0 && <span className="h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-leaf" style={{ width: `${Math.min(100, (subtotal / settings.freeInsideDhaka) * 100)}%` }} /></span>}
              <p className="text-sm text-muted-foreground">{toFree === null ? "Delivery is added at checkout." : toFree > 0 ? `Add ${taka(toFree)} more for free delivery in Dhaka.` : "You get free delivery in Dhaka."}</p>
              {hasProblem ? (
                <Button size="lg" className="h-12" disabled>Fix the stock issue first</Button>
              ) : (
                <Link href="/checkout" onClick={close} className={buttonVariants({ size: "lg", className: "h-12 text-base shadow-lift" })}>Checkout</Link>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
