"use client";

import { MessageCircle, Phone, Printer, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CustomerHistory } from "@/components/admin/customer-history";
import { PaymentReview } from "@/components/admin/payment-review";
import { PagedList, StatusBadge, useAdmin, useSave } from "@/components/admin/shared";
import { OptionSelect } from "@/components/form-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { num, dateTime, ORDER_STATUS, taka, whatsappLink, ZONES } from "@/lib/format";

const printLink = (ids, type) => `/admin/print?type=${type}&ids=${ids.join(",")}`;

function PrintLinks({ ids }) {
  return ["invoice", "packing"].map((type) => (
    <a key={type} href={printLink(ids, type)} target="_blank" className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Printer /> {type === "invoice" ? "Invoice" : "Packing slip"}
    </a>
  ));
}

function OrderCard({ order: o, riders, selected, onSelect }) {
  const [note, setNote] = useState(o.adminNote ?? "");
  const save = useSave((data) => api.patch(`/admin/orders/${o.id}`, data));
  const date = o.deliveryDate?.slice(0, 10) ?? "";
  // বন্ধ হয়ে যাওয়া কর্মচারীর নামও পুরোনো অর্ডারে দেখা যায়
  const riderOptions = { NONE: "No delivery person", ...(o.rider && { [o.rider.id]: o.rider.name }), ...riders };
  return (
    <Card>
      <CardContent className="grid gap-5 md:grid-cols-[1fr_1.2fr_15rem] md:divide-x [&>*]:md:pr-5 [&>*:last-child]:pr-0">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-lg font-bold tracking-wide">
            <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select ${o.code}`} className="size-4 accent-primary" />
            {o.code} <StatusBadge status={o.status} labels={ORDER_STATUS} />
          </p>
          <p className="text-sm text-muted-foreground">{dateTime(o.createdAt)}{o.utmSource && `, ${o.utmSource}`}{o.utmCampaign && ` / ${o.utmCampaign}`}{o.landing && `, /l/${o.landing}`}</p>
          <p className="pt-1 font-medium">{o.customerName}</p>
          <CustomerHistory phone={o.phone} customer={o.customer} />
          <p className="text-sm whitespace-pre-line">{o.address} ({o.area ?? ZONES[o.zone]})</p>
          {o.note && <p className="text-sm">Customer note: {o.note}</p>}
          {o.riderNote && <p className="text-sm text-destructive">Delivery problem: {o.riderNote}</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            <a href={`tel:${o.phone}`} className={buttonVariants({ variant: "outline" })}><Phone /> {o.phone}</a>
            <a href={whatsappLink(o.phone, `আপনার ফলের অর্ডার ${o.code}, মোট ৳${o.total}`)} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon" })}><MessageCircle /></a>
            {o.status === "DELIVERED" && <a href={whatsappLink(o.phone, `আপনার অর্ডার ${o.code} কেমন লাগল? এখানে রিভিউ লিখতে পারেন: ${window.location.origin}/track?code=${o.code}`)} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline" })}><Star /> Ask for a review</a>}
          </div>
        </div>
        <div className="space-y-3">
          <dl className="space-y-1 rounded-lg bg-muted/60 p-3 text-sm">
            {o.items.map((i) => <div key={i.id} className="flex justify-between gap-3"><dt>{i.productName}, {i.label} × {num(i.quantity)}</dt><dd>{taka(i.price * i.quantity)}</dd></div>)}
            {o.couponCode && <div className="flex justify-between text-muted-foreground"><dt>Coupon {o.couponCode}</dt><dd>{o.discount ? taka(-o.discount) : "Free delivery"}</dd></div>}
            <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{taka(o.deliveryCharge)}</dd></div>
            <div className="flex justify-between border-t pt-1 text-base font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
          </dl>
          <PaymentReview key={`${o.paymentStatus}${o.trxId}`} order={o} />
          <div className="flex gap-2"><PrintLinks ids={[o.id]} /></div>
        </div>
        <div className="space-y-2">
          <OptionSelect options={ORDER_STATUS} value={o.status} onChange={(status) => status !== o.status && save.mutate({ status })} aria-label="Order status" disabled={save.isPending} className="w-full" />
          <OptionSelect options={riderOptions} value={o.rider?.id ?? "NONE"} onChange={(id) => save.mutate({ riderId: id === "NONE" ? null : id })} aria-label="Delivery person" disabled={save.isPending} className="w-full" />
          <label className="flex items-center gap-2 text-sm whitespace-nowrap">Deliver on <Input type="date" key={date} defaultValue={date} onBlur={(e) => e.target.value !== date && save.mutate({ deliveryDate: e.target.value || null })} /></label>
          {o.deliverySlot && <p className="text-sm">{o.deliverySlot}</p>}
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Private note" aria-label="Private note" />
          {note !== (o.adminNote ?? "") && <Button size="sm" disabled={save.isPending} onClick={() => save.mutate({ adminNote: note })}>Save note</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

function Orders() {
  const start = useSearchParams().get("status") ?? "ALL";
  const [selected, setSelected] = useState([]);
  const riderList = useAdmin("riders");
  const riders = Object.fromEntries((riderList.data ?? []).map((r) => [r.id, r.name]));
  const toggle = (id) => setSelected((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  return (
    <PagedList key={start} start={start} path="orders" labels={{ ...ORDER_STATUS, PAYMENT: "Check payment" }} byDate>
      {(orders) => (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {selected.length ? (
              <>
                <span>{num(selected.length)} selected</span>
                <PrintLinks ids={selected} />
                <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear</Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setSelected(orders.map((o) => o.id))}>Select all on this page to print</Button>
            )}
          </div>
          {orders.map((o) => <OrderCard key={o.id} order={o} riders={riders} selected={selected.includes(o.id)} onSelect={() => toggle(o.id)} />)}
        </div>
      )}
    </PagedList>
  );
}

export default function OrdersPage() {
  return <Suspense><Orders /></Suspense>;
}
