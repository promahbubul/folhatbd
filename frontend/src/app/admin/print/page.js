"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loadable, useAdmin } from "@/components/admin/shared";
import { LogoMark } from "@/components/shop/logo";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { dateTime, day, dueOf, num, PAYMENT, taka, ZONES } from "@/lib/format";

function Sheet({ order: o, packing, shop }) {
  return (
    <article className="mx-auto max-w-2xl break-after-page space-y-5 border bg-white p-8 text-black last:break-after-auto print:max-w-none print:border-0 print:p-0" style={{ borderTop: "6px solid #c8243d" }}>
      <header className="flex items-start justify-between gap-6 border-b pb-4">
        <div>
          <p className="flex items-center gap-2 text-2xl font-bold text-primary"><LogoMark className="size-8" />{shop.shopName}</p>
          <p className="mt-1 text-sm whitespace-pre-line">{[shop.address, shop.phone].filter(Boolean).join("\n")}</p>
        </div>
        <div className="text-right">
          <h1 className="text-xl font-bold">{packing ? "Packing slip" : "Invoice"}</h1>
          <p className="font-semibold">{o.code}</p>
          <p className="text-sm">{dateTime(o.createdAt)}</p>
        </div>
      </header>
      <div className="flex justify-between gap-6">
        <div>
          <p className="font-semibold">{o.customerName}</p>
          <p>{o.phone}</p>
          <p className="max-w-sm whitespace-pre-line">{o.address}</p>
          <p>{o.area ?? ZONES[o.zone]}</p>
        </div>
        <div className="text-right text-sm">
          {o.deliveryDate && <p>Deliver on {day(o.deliveryDate)}</p>}
          {o.deliverySlot && <p>{o.deliverySlot}</p>}
          {o.rider && <p>By {o.rider.name}</p>}
        </div>
      </div>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-black text-sm">
            <th className="py-1.5">Fruit</th><th>Pack</th><th className="text-right">Quantity</th>
            {packing ? <th className="text-right">Packed</th> : <><th className="text-right">Price</th><th className="text-right">Total</th></>}
          </tr>
        </thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.id} className="border-b">
              <td className="py-2"><span className="font-medium">{i.productName}</span>{packing && i.uses && <span className="block text-sm">{i.uses.map((u) => `${u.name} ${num(u.quantity)}`).join(", ")}</span>}</td><td>{i.label}</td><td className="text-right">{num(i.quantity)}</td>
              {packing ? <td><span className="ml-auto block size-5 border border-black" /></td> : <><td className="text-right">{taka(i.price)}</td><td className="text-right">{taka(i.price * i.quantity)}</td></>}
            </tr>
          ))}
        </tbody>
      </table>
      {packing ? (
        <p className="text-lg font-bold">{dueOf(o) ? `Collect ${taka(dueOf(o))}` : "Paid. Nothing to collect."}</p>
      ) : (
        <dl className="ml-auto w-56 space-y-1">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>{taka(-o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{taka(o.deliveryCharge)}</dd></div>
          <div className="flex justify-between border-t border-black pt-1 text-lg font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
          {o.paidAmount > 0 && <div className="flex justify-between"><dt>Paid{o.paymentMethod !== "COD" && `, ${PAYMENT[o.paymentMethod]}`}</dt><dd>{taka(o.paidAmount)}</dd></div>}
          {o.paidAmount > 0 && <div className="flex justify-between font-bold"><dt>Due</dt><dd>{taka(dueOf(o))}</dd></div>}
        </dl>
      )}
      {o.note && <p>Customer note: {o.note}</p>}
      {!packing && <p className="border-t pt-3 text-sm">ফলে কোনো সমস্যা থাকলে ২৪ ঘণ্টার মধ্যে ছবিসহ আমাদের জানান। ধন্যবাদ।</p>}
    </article>
  );
}

function Sheets() {
  const params = useSearchParams();
  const orders = useAdmin("orders/print", { ids: params.get("ids") });
  const shop = useQuery({ queryKey: ["settings"], queryFn: () => api.get("/settings") });
  return (
    <main className="flex-1 space-y-6 bg-muted p-6 print:space-y-0 print:bg-white print:p-0">
      <Button size="lg" className="mx-auto flex print:hidden" disabled={!orders.data || !shop.data} onClick={() => window.print()}><Printer /> Print</Button>
      <Loadable query={orders}>
        {(list) => shop.data && list.map((o) => <Sheet key={o.id} order={o} packing={params.get("type") === "packing"} shop={shop.data} />)}
      </Loadable>
    </main>
  );
}

export default function PrintPage() {
  return <Suspense><Sheets /></Suspense>;
}
