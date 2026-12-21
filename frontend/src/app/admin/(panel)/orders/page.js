"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { CustomerHistory } from "@/components/admin/customer-history";
import { PagedList, StatusBadge, useSave } from "@/components/admin/shared";
import { OptionSelect } from "@/components/form-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { num, dateTime, ORDER_STATUS, taka, whatsappLink, ZONES } from "@/lib/format";

function OrderCard({ order: o }) {
  const [note, setNote] = useState(o.adminNote ?? "");
  const save = useSave((data) => api.patch(`/admin/orders/${o.id}`, data));
  return (
    <Card>
      <CardContent className="grid gap-4 md:grid-cols-[1fr_1.2fr_15rem]">
        <div className="space-y-1">
          <p className="flex items-center gap-2 font-semibold">{o.code} <StatusBadge status={o.status} labels={ORDER_STATUS} /></p>
          <p className="text-sm text-muted-foreground">{dateTime(o.createdAt)}{o.utmSource && `, ${o.utmSource}`}{o.utmCampaign && ` / ${o.utmCampaign}`}</p>
          <p className="pt-1 font-medium">{o.customerName}</p>
          <CustomerHistory phone={o.phone} customer={o.customer} />
          <p className="text-sm whitespace-pre-line">{o.address} ({ZONES[o.zone]})</p>
          {o.note && <p className="text-sm">Customer note: {o.note}</p>}
          <div className="flex gap-2 pt-1">
            <a href={`tel:${o.phone}`} className={buttonVariants({ variant: "outline" })}><Phone /> {o.phone}</a>
            <a href={whatsappLink(o.phone, `আপনার ফলের অর্ডার ${o.code}, মোট ৳${o.total}`)} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon" })}><MessageCircle /></a>
          </div>
        </div>
        <dl className="space-y-1 text-sm">
          {o.items.map((i) => <div key={i.id} className="flex justify-between gap-3"><dt>{i.productName}, {i.label} × {num(i.quantity)}</dt><dd>{taka(i.price * i.quantity)}</dd></div>)}
          <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{taka(o.deliveryCharge)}</dd></div>
          <div className="flex justify-between border-t pt-1 text-base font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
        </dl>
        <div className="space-y-2">
          <OptionSelect options={ORDER_STATUS} value={o.status} onChange={(status) => status !== o.status && save.mutate({ status })} aria-label="Order status" disabled={save.isPending} className="w-full" />
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Private note" aria-label="Private note" />
          {note !== (o.adminNote ?? "") && <Button size="sm" disabled={save.isPending} onClick={() => save.mutate({ adminNote: note })}>Save note</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Orders() {
  return (
    <PagedList path="orders" labels={ORDER_STATUS}>
      {(orders) => <div className="space-y-3">{orders.map((o) => <OrderCard key={o.id} order={o} />)}</div>}
    </PagedList>
  );
}
