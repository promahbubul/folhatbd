"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { CustomerHistory } from "@/components/admin/customer-history";
import { PagedList, StatusBadge, useIsOwner, useSave } from "@/components/admin/shared";
import { OptionSelect } from "@/components/form-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { CUSTOM_STATUS, dateTime, whatsappLink } from "@/lib/format";

function CustomOrderCard({ order: o }) {
  const [price, setPrice] = useState(o.quotedPrice ?? "");
  const [cost, setCost] = useState(o.cost ?? "");
  const [note, setNote] = useState(o.adminNote ?? "");
  const isOwner = useIsOwner();
  const save = useSave((data) => api.patch(`/admin/custom-orders/${o.id}`, data));
  const changed = String(price) !== String(o.quotedPrice ?? "") || String(cost) !== String(o.cost ?? "") || note !== (o.adminNote ?? "");
  const submit = () => {
    const quotedPrice = price === "" ? null : Number(price);
    // নতুন অর্ডারে দাম বসালে অবস্থাও নিজে থেকে বদলায়
    save.mutate({ quotedPrice, adminNote: note, ...(isOwner && { cost: cost === "" ? null : Number(cost) }), ...(o.status === "NEW" && quotedPrice && { status: "QUOTED" }) });
  };
  return (
    <Card>
      <CardContent className="grid gap-4 md:grid-cols-[1fr_1.2fr_15rem]">
        <div className="space-y-1">
          <p className="flex items-center gap-2 font-semibold">{o.code} <StatusBadge status={o.status} labels={CUSTOM_STATUS} /></p>
          <p className="text-sm text-muted-foreground">{dateTime(o.createdAt)}</p>
          <p className="pt-1 font-medium">{o.customerName}</p>
          <CustomerHistory phone={o.phone} customer={o.customer} />
          {o.address && <p className="text-sm whitespace-pre-line">{o.address}</p>}
          <div className="flex gap-2 pt-1">
            <a href={`tel:${o.phone}`} className={buttonVariants({ variant: "outline" })}><Phone /> {o.phone}</a>
            <a href={whatsappLink(o.phone, `আপনার কাস্টম অর্ডার ${o.code}${o.quotedPrice ? `, দাম ৳${o.quotedPrice}` : ""}`)} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon" })}><MessageCircle /></a>
          </div>
        </div>
        <p className="whitespace-pre-line">{o.details}</p>
        <div className="space-y-2">
          <OptionSelect options={CUSTOM_STATUS} value={o.status} onChange={(status) => status !== o.status && save.mutate({ status })} aria-label="Order status" disabled={save.isPending} className="w-full" />
          <Input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Total price (৳)" aria-label="Total price" />
          {isOwner && <Input type="number" min="0" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Your cost (৳)" aria-label="Your cost" />}
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Private note" aria-label="Private note" />
          {changed && <Button size="sm" disabled={save.isPending} onClick={submit}>Save</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CustomOrders() {
  return (
    <PagedList path="custom-orders" labels={CUSTOM_STATUS}>
      {(orders) => <div className="space-y-3">{orders.map((o) => <CustomOrderCard key={o.id} order={o} />)}</div>}
    </PagedList>
  );
}
