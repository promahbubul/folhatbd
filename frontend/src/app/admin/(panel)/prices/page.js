"use client";

import { useState } from "react";
import { Loadable, useAdmin, useSave } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { num, taka } from "@/lib/format";

const FIELDS = { costPrice: "Cost", price: "Price", stock: "Stock" };

export default function Prices() {
  const query = useAdmin("products");
  const [edits, setEdits] = useState({}); // { variantId: { price: "120" } }
  const count = Object.keys(edits).length;

  const save = useSave(async () => {
    const results = await Promise.allSettled(
      Object.entries(edits).map(([id, data]) => api.patch(`/admin/variants/${id}`, data).then(() => id)),
    );
    // যেগুলো সেভ হয়নি সেগুলো ঘরে থেকে যায়
    const done = new Set(results.filter((r) => r.status === "fulfilled").map((r) => r.value));
    setEdits((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !done.has(id))));
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
  }, { message: "New rates are live" });

  const change = (v, field, value) =>
    setEdits(({ [v.id]: row, ...rest }) => {
      const next = { ...row, [field]: value };
      if (value === String(v[field])) delete next[field];
      return Object.keys(next).length ? { ...rest, [v.id]: next } : rest;
    });
  const invalid = Object.values(edits).some((row) => Object.values(row).some((v) => !/^\d+$/.test(v)));

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-background py-2">
        <p className="text-muted-foreground">Edit any box, then save everything at once.</p>
        <Button size="lg" disabled={!count || invalid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Spinner />} Save{count > 0 && ` (${num(count)})`}</Button>
      </div>
      <Loadable query={query}>
        {(products) => (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Fruit</TableHead>{Object.values(FIELDS).map((l) => <TableHead key={l}>{l}</TableHead>)}<TableHead>Profit</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {products.flatMap((p) => p.variants.map((v) => {
                const row = { ...v, ...edits[v.id] };
                const profit = Number(row.price) - Number(row.costPrice);
                return (
                  <TableRow key={v.id}>
                    <TableCell><span className="font-medium">{p.name}</span><br /><span className="text-muted-foreground">{v.label}</span></TableCell>
                    {Object.entries(FIELDS).map(([field, label]) => (
                      <TableCell key={field}>
                        <Input type="number" min="0" inputMode="numeric" value={row[field]} onChange={(e) => change(v, field, e.target.value)} aria-label={`${p.name} ${v.label} ${label}`} className={`h-9 w-24 ${edits[v.id]?.[field] !== undefined ? "border-primary bg-secondary" : ""}`} />
                      </TableCell>
                    ))}
                    <TableCell className={profit < 0 ? "font-semibold text-destructive" : ""}>{profit < 0 ? `-${taka(-profit)}` : taka(profit)}</TableCell>
                  </TableRow>
                );
              }))}
            </TableBody>
          </Table>
        )}
      </Loadable>
    </>
  );
}
