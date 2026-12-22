import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderPayment } from "@/components/shop/payment-box";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Order placed", robots: { index: false } };

export default async function OrderPlaced({ params }) {
  const { code } = await params;
  if (!/^F[HC][2-9A-Z]{7}$/.test(code)) notFound();
  const custom = code.startsWith("FC");
  return (
    <div className="mx-auto max-w-md space-y-5 py-8 text-center">
      <CircleCheck className="mx-auto size-14 text-primary" />
      <h1 className="text-2xl font-bold">{custom ? "We got your list" : "Order received"}</h1>
      <p className="text-lg text-muted-foreground">{custom ? "We will call you with the price." : "We will call you to confirm it."}</p>
      <div className="rounded border bg-card p-5">
        <p className="text-muted-foreground">Order code</p>
        <p className="text-3xl font-bold tracking-wider select-all">{code}</p>
        <p className="mt-1 text-sm text-muted-foreground">Write this down or take a screenshot.</p>
      </div>
      {!custom && <OrderPayment code={code} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href={`/track?code=${code}`} className={buttonVariants({ size: "lg", className: "h-11" })}>Track this order</Link>
        <Link href="/products" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11" })}>Keep shopping</Link>
      </div>
    </div>
  );
}
