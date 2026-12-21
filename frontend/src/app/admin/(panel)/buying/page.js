"use client";

import { Printer } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loadable, useAdmin, useIsOwner } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { num, qty, taka, today } from "@/lib/format";

export default function Buying() {
  const isOwner = useIsOwner();
  const [until, setUntil] = useState(() => today(1));
  const query = useAdmin("buying", { until: until || undefined });
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <label className="flex items-center gap-2">For orders due by <Input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className="h-9 w-40" /></label>
        <Button variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
      </div>
      <p className="max-w-prose text-muted-foreground print:hidden">Orders without a delivery date are always included. &quot;Buy&quot; covers confirmed orders that your stock can&apos;t fill.</p>
      <Loadable query={query}>
        {({ fruits, customOrders }) => (
          <>
            {fruits.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Fruit</TableHead><TableHead>Buy</TableHead><TableHead>If new orders confirm</TableHead><TableHead>Packs to make</TableHead><TableHead>Confirmed</TableHead><TableHead>In the shop</TableHead>{isOwner && <TableHead>Rough cost</TableHead>}</TableRow></TableHeader>
                <TableBody>
                  {fruits.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">{f.name}</TableCell>
                      <TableCell className={f.buy ? "text-base font-bold" : "text-muted-foreground"}>{f.buy ? qty(f.buy, f.unit) : "Enough"}</TableCell>
                      <TableCell>{f.buyWithNew ? qty(f.buyWithNew, f.unit) : "Enough"}</TableCell>
                      <TableCell className="whitespace-normal">{f.packs.map((p) => `${p.label} × ${num(p.count)}`).join(", ")}</TableCell>
                      <TableCell>{qty(f.confirmed, f.unit)}</TableCell>
                      <TableCell>{qty(f.onHand, f.unit)}</TableCell>
                      {isOwner && <TableCell>{f.estimate ? taka(f.estimate) : ""}</TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="py-10 text-center text-muted-foreground">No orders waiting. New orders show up here.</p>
            )}
            {isOwner && fruits.some((f) => f.estimate) && <p className="text-right font-semibold">About {taka(fruits.reduce((n, f) => n + f.estimate, 0))} at your average cost so far</p>}
            {customOrders.length > 0 && (
              <section className="space-y-2 border-t pt-4">
                <h2 className="font-semibold">Accepted <Link href="/admin/custom-orders" className="text-primary underline">custom orders</Link></h2>
                <ul className="divide-y">{customOrders.map((o) => <li key={o.id} className="py-2"><span className="font-medium">{o.code}, {o.customerName}</span><p className="whitespace-pre-line">{o.details}</p></li>)}</ul>
              </section>
            )}
          </>
        )}
      </Loadable>
    </>
  );
}
