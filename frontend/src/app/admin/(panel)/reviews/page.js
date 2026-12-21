"use client";

import { Check, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete, Loadable, Pager, useAdmin, useSave } from "@/components/admin/shared";
import { Stars } from "@/components/shop/reviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";

const STATUS = { PENDING: "Waiting", APPROVED: "On the site", HIDDEN: "Hidden" };

export default function Reviews() {
  const [{ status, page }, setFilter] = useState({ status: "PENDING", page: 1 });
  const [deleting, setDeleting] = useState(null);
  const query = useAdmin("reviews", { page, status });
  const save = useSave(({ id, ...data }) => api.patch(`/admin/reviews/${id}`, data));
  const remove = useSave((id) => api.delete(`/admin/reviews/${id}`), { message: "Deleted" });
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Only customers whose order was delivered can write one. Show honest bad reviews too: buyers trust a mix more than perfect scores.</p>
      <Tabs value={status} onValueChange={(s) => setFilter({ status: s, page: 1 })}>
        <TabsList>{Object.entries(STATUS).map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}</TabsList>
      </Tabs>
      <Loadable query={query}>
        {(data) => (
          <div className="space-y-3">
            {!data.items.length && <p className="py-10 text-center text-muted-foreground">No reviews here</p>}
            {data.items.map((r) => (
              <Card key={r.id}>
                <CardContent className="space-y-2">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{r.product.name} <Stars value={r.rating} /> <Badge variant="outline">{STATUS[r.status]}</Badge></p>
                  <p className="text-sm text-muted-foreground">{r.name}, order {r.order.code}, {r.order.phone}. {dateTime(r.createdAt)}</p>
                  {r.body && <p className="max-w-prose whitespace-pre-line">{r.body}</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.status !== "APPROVED" && <Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate({ id: r.id, status: "APPROVED" })}><Check /> Show on site</Button>}
                    {r.status !== "HIDDEN" && <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate({ id: r.id, status: "HIDDEN" })}><EyeOff /> Hide</Button>}
                    <Button variant="ghost" size="icon" aria-label={`Delete the review from ${r.name}`} onClick={() => setDeleting({ id: r.id, name: `Review from ${r.name}` })}><Trash2 /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            <Pager data={data} page={page} onChange={(p) => setFilter({ status, page: p })} />
          </div>
        )}
      </Loadable>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
