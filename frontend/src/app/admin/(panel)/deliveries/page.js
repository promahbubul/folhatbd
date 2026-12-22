"use client";

import { MapPin, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { Loadable, StatusBadge, useAdmin, useMe, useSave } from "@/components/admin/shared";
import { OptionSelect } from "@/components/form-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { day, dueOf, num, PAYMENT, ORDER_STATUS, taka, whatsappLink } from "@/lib/format";

function Delivery({ order: o, showRider }) {
  const [failing, setFailing] = useState(false);
  const [note, setNote] = useState(o.riderNote ?? "");
  const save = useSave((data) => api.patch(`/admin/deliveries/${o.id}`, data));
  const done = o.status === "DELIVERED";
  const due = dueOf(o);
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-semibold">{o.code} <StatusBadge status={o.status} labels={ORDER_STATUS} /></p>
            <p className="text-sm text-muted-foreground">{[o.deliveryDate && day(o.deliveryDate), o.deliverySlot, showRider && o.rider?.name].filter(Boolean).join(", ")}</p>
          </div>
          <p className="text-right"><span className="text-sm text-muted-foreground">{done ? "Collected" : "Collect"}</span><br /><span className="text-xl font-bold">{taka(due)}</span>{o.paidAmount > 0 && <><br /><span className="text-sm text-muted-foreground">{taka(o.paidAmount)} already paid</span></>}</p>
        </div>
        <div>
          <p className="font-medium">{o.customerName}</p>
          <p className="whitespace-pre-line">{o.address}{o.area && ` (${o.area})`}</p>
          {o.note && <p className="text-sm">Customer note: {o.note}</p>}
          {!done && o.paymentStatus === "PENDING" && <p className="text-sm text-destructive">The customer says they paid by {PAYMENT[o.paymentMethod]}. Call the office before you collect money.</p>}
          {!done && o.riderNote && <p className="text-sm text-destructive">Not delivered: {o.riderNote}</p>}
        </div>
        <p className="text-sm">{o.items.map((i) => `${i.productName}, ${i.label} × ${num(i.quantity)}`).join("; ")}</p>
        {!done && (
          <>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${o.phone}`} className={buttonVariants({ variant: "outline", className: "h-11" })}><Phone /> {o.phone}</a>
              <a href={whatsappLink(o.phone, `আপনার ফলের অর্ডার ${o.code} নিয়ে আসছি। ${due ? `দিতে হবে ৳${due}` : "টাকা পাওয়া গেছে, আর কিছু দিতে হবে না"}`)} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon", className: "size-11" })}><MessageCircle /></a>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", className: "h-11" })}><MapPin /> Map</a>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {o.status === "CONFIRMED" ? (
                <Button className="h-11" disabled={save.isPending} onClick={() => save.mutate({ status: "SHIPPED" })}>Start delivery</Button>
              ) : (
                <Button className="h-11" disabled={save.isPending} onClick={() => save.mutate({ status: "DELIVERED" })}>{due ? "Delivered and paid" : "Delivered"}</Button>
              )}
              <Button variant="outline" className="h-11" onClick={() => setFailing(!failing)}>Couldn&apos;t deliver</Button>
            </div>
            {failing && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ riderNote: note }, { onSuccess: () => setFailing(false) }); }}>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ফোন ধরেনি" aria-label="Reason" required className="h-11" />
                <Button type="submit" className="h-11" disabled={save.isPending}>Save</Button>
              </form>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RiderFilter({ value, onChange }) {
  const riders = useAdmin("riders");
  return <OptionSelect options={{ ALL: "Everyone", ...Object.fromEntries((riders.data ?? []).map((r) => [r.id, r.name])) }} value={value} onChange={onChange} aria-label="Delivery person" className="w-52" />;
}

const sum = (list) => taka(list.reduce((n, o) => n + dueOf(o), 0));

export default function Deliveries() {
  const isRider = useMe()?.role === "rider";
  const [riderId, setRiderId] = useState("ALL");
  const query = useAdmin("deliveries", { riderId: riderId === "ALL" ? undefined : riderId });
  return (
    <>
      {!isRider && <RiderFilter value={riderId} onChange={setRiderId} />}
      <Loadable query={query}>
        {(orders) => {
          const done = orders.filter((o) => o.status === "DELIVERED");
          const todo = orders.filter((o) => o.status !== "DELIVERED");
          return (
            <>
              <p className="text-lg"><strong>{num(todo.length)}</strong> to deliver, {sum(todo)} to collect. <strong>{num(done.length)}</strong> delivered today, {sum(done)} collected.</p>
              {!orders.length && <p className="py-10 text-center text-muted-foreground">{isRider ? "No deliveries for you right now" : "Choose a delivery person on an order and it shows up here"}</p>}
              <div className="grid gap-3 lg:grid-cols-2">{[...todo, ...done].map((o) => <Delivery key={o.id} order={o} showRider={!isRider} />)}</div>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
