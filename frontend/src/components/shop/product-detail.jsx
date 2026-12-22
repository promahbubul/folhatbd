"use client";

import { HandCoins, MessageCircle, RefreshCcw, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { askLink, useAddToCart } from "@/components/shop/add-button";
import { FruitImage } from "@/components/shop/fruit-image";
import { PackPicker, usePack } from "@/components/shop/pack-picker";
import { Price } from "@/components/shop/price";
import { Button, buttonVariants } from "@/components/ui/button";
import { qty, taka, whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Gallery({ product }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="space-y-3 self-start md:sticky md:top-40">
      <FruitImage priority src={product.images[index]?.url} alt={product.name} className="w-full rounded-xl border shadow-card" />
      {product.images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1">
          {product.images.map((img, i) => (
            <button key={img.url} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === index} onClick={() => setIndex(i)} className={cn("shrink-0 overflow-hidden rounded-lg ring-2 ring-offset-2 ring-offset-background transition", i === index ? "ring-primary" : "ring-transparent opacity-70 hover:opacity-100")}>
              <FruitImage src={img.url} alt="" className="size-16" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Contents({ product }) {
  if (!product.contents.length) return null;
  return (
    <div>
      <h2 className="font-semibold">In this pack</h2>
      <ul className="mt-2 divide-y rounded-xl border bg-card">
        {product.contents.map((c) => <li key={c.name} className="flex justify-between px-4 py-2.5"><span>{c.name}</span><span className="text-muted-foreground">{qty(c.quantity, c.unit)}</span></li>)}
      </ul>
    </div>
  );
}

const over = (amount) => amount && `, free from ${taka(amount)}`;

// দাম বসানো হয়নি এমন ফল। লিখে পাঠালে কাস্টম অর্ডারে আসে, তখন দাম জানানো যায়।
export function AskPanel({ product, settings }) {
  return (
    <div className="space-y-4 rounded-xl border border-primary/15 bg-secondary/50 p-5">
      <Price variant={product.variants[0]} />
      <p className="max-w-prose">এই ফলের দাম প্রতিদিনের আড়তের দর দেখে ঠিক হয়। কতটুকু লাগবে লিখে পাঠান, আমরা কল করে দাম ও কবে দিতে পারব জানাব।</p>
      <div className="flex flex-wrap gap-3">
        <Link href={askLink(product)} className={buttonVariants({ size: "lg", className: "h-12 px-6 text-base" })}>Ask for price</Link>
        {settings.whatsapp && <a href={whatsappLink(settings.whatsapp, `${product.name} এর দাম জানতে চাই`)} target="_blank" rel="noopener" className={buttonVariants({ size: "lg", variant: "outline", className: "h-12 px-6 text-base" })}><MessageCircle /> WhatsApp</a>}
      </div>
    </div>
  );
}

export function PurchasePanel({ product, settings }) {
  const router = useRouter();
  const add = useAddToCart();
  const pack = usePack(product);
  const { variant, quantity, soldOut } = pack;
  const buyNow = () => {
    add(product, variant, quantity, { openCart: false });
    router.push("/checkout");
  };

  return (
    <div className="space-y-5">
      <Price variant={variant} className="text-3xl" save />
      <PackPicker product={product} pack={pack} />
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" variant="outline" className="h-12 border-primary/40 text-base text-primary" disabled={soldOut} onClick={() => add(product, variant, quantity)}>Add to cart</Button>
        <Button size="lg" className="h-12 text-base shadow-lift" disabled={soldOut} onClick={buyNow}>Buy now</Button>
      </div>
      <ul className="divide-y rounded-xl border bg-card text-sm shadow-card">
        <li className="flex items-start gap-3 p-3.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><Truck className="size-5" /></span><span><span className="block font-semibold">Delivery</span><span className="text-muted-foreground">Dhaka {taka(settings.deliveryInsideDhaka)}{over(settings.freeInsideDhaka)}{settings.timeInsideDhaka && `, ${settings.timeInsideDhaka}`}. Outside Dhaka {taka(settings.deliveryOutsideDhaka)}{over(settings.freeOutsideDhaka)}{settings.timeOutsideDhaka && `, ${settings.timeOutsideDhaka}`}.</span></span></li>
        <li className="flex items-start gap-3 p-3.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><HandCoins className="size-5" /></span><span><span className="block font-semibold">Cash on delivery</span><span className="text-muted-foreground">Check the fruit, then pay.</span></span></li>
        <li className="flex items-start gap-3 p-3.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><RefreshCcw className="size-5" /></span><span><span className="block font-semibold">Something wrong?</span><span className="text-muted-foreground">Tell us within 24 hours with a photo. <Link href="/returns" className="font-medium text-foreground underline underline-offset-2">Return policy</Link></span></span></li>
      </ul>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t bg-card/95 px-4 py-2.5 shadow-lift backdrop-blur md:hidden">
        <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm text-muted-foreground">{variant.label} × {quantity}</p><p className="text-lg font-bold">{taka(variant.price * quantity)}</p></div>
        <Button size="lg" className="h-11 px-8 text-base" disabled={soldOut} onClick={buyNow}>{soldOut ? "Out of stock" : "Buy now"}</Button>
      </div>
    </div>
  );
}
