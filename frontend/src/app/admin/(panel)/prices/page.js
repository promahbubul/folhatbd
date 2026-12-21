"use client";

import { Fragment, useState } from "react";
import { comboCost, comboStock, Loadable, useAdmin, useFruitFilter, useSave } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { num, taka } from "@/lib/format";

const NUMBER = /^-?\d+(\.\d+)?$/;

export default function Prices() {
  const query = useAdmin("products");
  const [filter, filterBar] = useFruitFilter();
  const [edits, setEdits] = useState({}); // { "v12": { price: "120" }, "p3": { stock: "40", stockWas: "35.000" } }
  const count = Object.keys(edits).length;

  const save = useSave(async () => {
    const results = await Promise.allSettled(
      Object.entries(edits).map(([key, data]) =>
        api.patch(key[0] === "v" ? `/admin/variants/${key.slice(1)}` : `/admin/products/${key.slice(1)}/stock`, data).then(() => key),
      ),
    );
    // যেগুলো সেভ হয়নি সেগুলো ঘরে থেকে যায়
    const done = new Set(results.filter((r) => r.status === "fulfilled").map((r) => r.value));
    setEdits((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !done.has(key))));
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
  }, { message: "New rates are live" });

  const change = (key, record, field, value) =>
    setEdits(({ [key]: row, ...rest }) => {
      const next = { ...row, [field]: value, ...(field === "stock" && { stockWas: row?.stockWas ?? record.stock }) };
      if (value !== "" && Number(value) === Number(record[field])) {
        delete next[field];
        if (field === "stock") delete next.stockWas;
      }
      return Object.keys(next).length ? { ...rest, [key]: next } : rest;
    });
  const invalid = Object.values(edits).some((row) => Object.values(row).some((v) => !NUMBER.test(v)));

  const box = (key, record, field, label, props) => (
    <Input type="number" min="0" inputMode="decimal" value={edits[key]?.[field] ?? Number(record[field])} onChange={(e) => change(key, record, field, e.target.value)} aria-label={label} className={`h-9 w-24 ${edits[key]?.[field] !== undefined ? "border-primary bg-secondary" : ""}`} {...props} />
  );

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-background py-2">
        <p className="text-muted-foreground">Purchases update cost and stock for you. Edit here only to correct them. A fruit with price 0 shows &quot;Price on request&quot; and can&apos;t be bought.</p>
        <Button size="lg" disabled={!count || invalid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Spinner />} Save{count > 0 && ` (${num(count)})`}</Button>
      </div>
      {filterBar}
      <Loadable query={query}>
        {(products) => (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Fruit</TableHead><TableHead>Cost</TableHead><TableHead>Stock</TableHead><TableHead>Price</TableHead><TableHead>Profit</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {filter(products).toSorted((a, b) => b.isActive - a.isActive).map((p) => (
                <Fragment key={p.id}>
                  <TableRow className="border-b-0 bg-muted/50">
                    <TableCell><span className="font-semibold">{p.name}</span>{!p.isActive && <span className="text-muted-foreground"> (hidden)</span>}<br /><span className="text-muted-foreground">per {p.unit}</span></TableCell>
                    {p.components.length ? (
                      <>
                        <TableCell>{taka(Math.round(comboCost(p)))}</TableCell>
                        <TableCell>{comboStock(p) ?? "Any"}</TableCell>
                        <TableCell colSpan={2} className="whitespace-normal text-muted-foreground">Combo: {p.components.map((c) => `${c.component.name} ${num(Number(c.quantity))} ${c.component.unit}`).join(", ")}</TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell>{box(`p${p.id}`, p, "unitCost", `${p.name} Cost`, { step: "0.01" })}</TableCell>
                        <TableCell>{box(`p${p.id}`, p, "stock", `${p.name} Stock`, { step: "0.001", min: undefined })}</TableCell>
                        <TableCell colSpan={2} className="text-muted-foreground">{p.preorder && "Takes orders without stock"}</TableCell>
                      </>
                    )}
                  </TableRow>
                  {p.variants.map((v) => {
                    const cost = (p.components.length ? comboCost(p) : Number(edits[`p${p.id}`]?.unitCost ?? p.unitCost)) * Number(v.size);
                    const price = Number(edits[`v${v.id}`]?.price ?? v.price);
                    const profit = Math.round(price - cost);
                    return (
                      <TableRow key={v.id}>
                        <TableCell className="pl-6">{v.label}</TableCell>
                        <TableCell className="text-muted-foreground">{taka(Math.round(cost))}</TableCell>
                        <TableCell />
                        <TableCell>{box(`v${v.id}`, v, "price", `${p.name} ${v.label} Price`, { step: "1" })}</TableCell>
                        <TableCell className={price && profit < 0 ? "font-semibold text-destructive" : ""}>{price ? taka(profit) : "-"}</TableCell>
                      </TableRow>
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </Loadable>
    </>
  );
}
