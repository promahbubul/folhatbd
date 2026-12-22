"use client";

import { useEffect, useRef, useState } from "react";
import { OrderForm } from "@/components/shop/order-form";
import { PackPicker, usePack } from "@/components/shop/pack-picker";
import { buttonVariants } from "@/components/ui/button";
import { num, taka } from "@/lib/format";
import { track } from "@/lib/tracking";

export function LandingOrder({ product, settings, areas, methods, slug }) {
  const pack = usePack(product);
  const { variant, quantity, soldOut } = pack;
  const section = useRef(null);
  const started = useRef(false);
  const [formVisible, setFormVisible] = useState(false);

  // ফর্ম স্ক্রিনে এলে নিচের বাটন সরে যায়, যাতে লেখা ঢেকে না ফেলে
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting));
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  const start = () => {
    if (started.current) return;
    started.current = true;
    track("InitiateCheckout", { value: variant.price * quantity, currency: "BDT", num_items: quantity });
  };

  return (
    <section ref={section} id="order" className="scroll-mt-20 space-y-6 rounded-xl border bg-card p-5 shadow-card sm:p-8" onFocusCapture={start}>
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Order now</h2>
        <p className="mt-1 text-muted-foreground">নাম, মোবাইল আর ঠিকানা দিন। আমরা কল করে কনফার্ম করব।</p>
      </div>
      <div className="max-w-xl space-y-5"><PackPicker product={product} pack={pack} /></div>
      <OrderForm
        settings={settings}
        areas={areas}
        methods={methods}
        lines={[{ variantId: variant.id, quantity, price: variant.price }]}
        subtotal={variant.price * quantity}
        hasProblem={soldOut || quantity > variant.stock}
        landing={slug}
        summary={<p className="flex justify-between gap-3"><span>{product.name}, {variant.label} × {num(quantity)}</span><span className="font-semibold">{taka(variant.price * quantity)}</span></p>}
      />
      {!formVisible && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t bg-background px-4 py-2.5 md:hidden">
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm text-muted-foreground">{variant.label}</p><p className="text-lg font-bold">{taka(variant.price)}</p></div>
          <a href="#order" className={buttonVariants({ size: "lg", className: "h-11 px-8 text-base" })}>Order now</a>
        </div>
      )}
    </section>
  );
}
