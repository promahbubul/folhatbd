"use client";

import { Check, MessageCircle, Phone, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete, Loadable, Pager, useAdmin, useSave } from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { dateTime, num, taka, whatsappLink } from "@/lib/format";

const STILL_ORDERING = 10 * 60_000;

export default function Leads() {
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const query = useAdmin("leads", { page });
  const mark = useSave(({ id, isCalled }) => api.patch(`/admin/leads/${id}`, { isCalled }));
  const remove = useSave((id) => api.delete(`/admin/leads/${id}`), { message: "Deleted" });
  return (
    <>
      <p className="max-w-prose text-muted-foreground">They typed their number at checkout but didn&apos;t finish. Call once to help. An entry goes away when that number places an order, or after 30 days.</p>
      <Loadable query={query}>
        {(data) => (
          <div className="space-y-3">
            {!data.items.length && <p className="py-10 text-center text-muted-foreground">No unfinished orders</p>}
            {data.items.map((l) => (
              <Card key={l.id}>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {l.name ?? "No name"} {l.isCalled ? <Badge variant="secondary">Called</Badge> : <Badge>Not called</Badge>}
                      {query.dataUpdatedAt - new Date(l.updatedAt) < STILL_ORDERING && <Badge variant="outline">May still be ordering</Badge>}
                    </p>
                    <p className="text-sm text-muted-foreground">{dateTime(l.updatedAt)}{l.utmSource && `, ${l.utmSource}`}{l.utmCampaign && ` / ${l.utmCampaign}`}{l.landing && `, /l/${l.landing}`}</p>
                    {l.address && <p className="text-sm whitespace-pre-line">{l.address}</p>}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a href={`tel:${l.phone}`} className={buttonVariants({ variant: "outline" })}><Phone /> {l.phone}</a>
                      <a href={whatsappLink(l.phone, "আসসালামু আলাইকুম। ফলের অর্ডারটি শেষ করতে কোনো সমস্যা হয়েছে?")} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon" })}><MessageCircle /></a>
                      <Button variant="secondary" disabled={mark.isPending} onClick={() => mark.mutate({ id: l.id, isCalled: !l.isCalled })}>{l.isCalled ? <><Undo2 /> Undo</> : <><Check /> Mark as called</>}</Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${l.phone}`} onClick={() => setDeleting({ id: l.id, name: l.phone })}><Trash2 /></Button>
                    </div>
                  </div>
                  <dl className="space-y-1 text-sm">
                    {l.items.map((i, n) => <div key={n} className="flex justify-between gap-3"><dt>{i.name}, {i.label} × {num(i.quantity)}</dt><dd>{taka(i.price * i.quantity)}</dd></div>)}
                    <div className="flex justify-between border-t pt-1 font-bold"><dt>Without delivery</dt><dd>{taka(l.subtotal)}</dd></div>
                  </dl>
                </CardContent>
              </Card>
            ))}
            <Pager data={data} page={page} onChange={setPage} />
          </div>
        )}
      </Loadable>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
