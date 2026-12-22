import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderPayment } from "@/components/shop/payment-box";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Order placed", robots: { index: false } };

const NEXT = {
  order: [["We call you", "অর্ডারটা ঠিক আছে কি না কল করে মিলিয়ে নেব।"], ["We pack and send", "আড়ত থেকে বেছে, প্যাক করে পাঠাব।"], ["You check, then pay", "ফল দেখে নিয়ে বাকি টাকা দেবেন।"]],
  custom: [["We check the market", "আড়তের আজকের দর দেখে দাম ঠিক করব।"], ["We call with the price", "দাম আর কবে দিতে পারব জানাব।"], ["You decide", "রাজি হলে তবেই অর্ডার হবে।"]],
};

export default async function OrderPlaced({ params }) {
  const { code } = await params;
  if (!/^F[HC][2-9A-Z]{7}$/.test(code)) notFound();
  const custom = code.startsWith("FC");
  return (
    <div className="mx-auto max-w-lg space-y-6 py-6 sm:py-10">
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand/10 text-brand"><CircleCheck className="size-9" /></span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">{custom ? "We got your list" : "Order received"}</h1>
        <p className="mt-1 text-lg text-muted-foreground">{custom ? "We will call you with the price." : "Thank you. We will call you to confirm it."}</p>
      </div>
      <div className="rounded-xl border border-dashed border-primary/30 bg-secondary/60 p-5 text-center">
        <p className="text-sm tracking-wide text-muted-foreground uppercase">Order code</p>
        <p className="mt-1 text-3xl font-bold tracking-widest select-all">{code}</p>
        <p className="mt-1 text-sm text-muted-foreground">Write this down or take a screenshot.</p>
      </div>
      {!custom && <OrderPayment code={code} />}
      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="font-bold">What happens next</h2>
        <ol className="mt-4 space-y-4">
          {NEXT[custom ? "custom" : "order"].map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">{i + 1}</span>
              <span><span className="block font-semibold">{title}</span><span className="text-muted-foreground">{text}</span></span>
            </li>
          ))}
        </ol>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href={`/track?code=${code}`} className={buttonVariants({ size: "lg", className: "h-11" })}>Track this order</Link>
        <Link href="/products" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11" })}>Keep shopping</Link>
      </div>
    </div>
  );
}
