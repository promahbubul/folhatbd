"use client";

import { Check, MessageCircle, Phone, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete, ListFooter, Loadable, useAdminList, useSave } from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { dateTime, whatsappLink } from "@/lib/format";

export default function Messages() {
  const [deleting, setDeleting] = useState(null);
  const query = useAdminList("messages");
  const read = useSave((id) => api.patch(`/admin/messages/${id}`), { message: "Marked as read" });
  const remove = useSave((id) => api.delete(`/admin/messages/${id}`), { message: "Deleted" });
  return (
    <>
      <Loadable query={query}>
        {(data) => (
          <div className="space-y-3">
            {!data.items.length && <p className="py-10 text-center text-muted-foreground">No messages yet</p>}
            {data.items.map((m) => (
              <Card key={m.id}>
                <CardContent className="space-y-2">
                  <p className="flex items-center gap-2 font-semibold">{m.name} {!m.isRead && <Badge>New</Badge>}</p>
                  <p className="text-sm text-muted-foreground">{dateTime(m.createdAt)}</p>
                  <p className="max-w-prose whitespace-pre-line">{m.body}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a href={`tel:${m.phone}`} className={buttonVariants({ variant: "outline" })}><Phone /> {m.phone}</a>
                    <a href={whatsappLink(m.phone)} target="_blank" rel="noopener" aria-label="WhatsApp" className={buttonVariants({ variant: "outline", size: "icon" })}><MessageCircle /></a>
                    {!m.isRead && <Button variant="secondary" onClick={() => read.mutate(m.id)}><Check /> Mark as read</Button>}
                    <Button variant="ghost" size="icon" aria-label="Delete message" onClick={() => setDeleting({ id: m.id, name: m.name })}><Trash2 /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            <ListFooter query={query} />
          </div>
        )}
      </Loadable>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
