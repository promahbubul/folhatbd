"use client";

import { useState } from "react";
import { Loadable, useAdmin } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EXPENSES, num, qty, taka, today } from "@/lib/format";

const monthStart = (d) => `${d.slice(0, 7)}-01`;
const lastMonthEnd = () => new Date(Date.parse(monthStart(today())) - 86_400_000).toISOString().slice(0, 10);
const PERIODS = {
  Today: () => ({ from: today(), to: today() }),
  "Last 7 days": () => ({ from: today(-6), to: today() }),
  "This month": () => ({ from: monthStart(today()), to: today() }),
  "Last month": () => ({ from: monthStart(lastMonthEnd()), to: lastMonthEnd() }),
};
const INCOME = { fruit: "Fruit sold", delivery: "Delivery charges", custom: "Custom orders" };
const SPENT = { fruit: "Cost of fruit sold", custom: "Cost of custom orders", waste: "Wastage", ...EXPENSES };

function Lines({ title, labels, values }) {
  const rows = Object.entries(labels).filter(([key]) => values[key]);
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        <dl>
          {rows.map(([key, label]) => <div key={key} className="flex justify-between border-b py-2"><dt>{label}</dt><dd>{taka(values[key])}</dd></div>)}
          <div className="flex justify-between pt-2 font-bold"><dt>Total</dt><dd>{taka(Object.values(values).reduce((a, b) => a + b, 0))}</dd></div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default function Report() {
  const [range, setRange] = useState(PERIODS["This month"]);
  const query = useAdmin("report", range);
  const set = (key) => (e) => e.target.value && setRange({ ...range, [key]: e.target.value });
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(PERIODS).map(([label, get]) => {
          const p = get();
          const active = p.from === range.from && p.to === range.to;
          return <Button key={label} variant={active ? "default" : "outline"} aria-pressed={active} onClick={() => setRange(p)}>{label}</Button>;
        })}
        <Input type="date" aria-label="From" value={range.from} onChange={set("from")} className="h-9 w-40" />
        <Input type="date" aria-label="To" value={range.to} onChange={set("to")} className="h-9 w-40" />
      </div>
      <Loadable query={query}>
        {(r) => (
          <>
            <Card>
              <CardHeader>
                <CardDescription>{r.profit < 0 ? "Loss" : "Profit"} after all costs</CardDescription>
                <CardTitle className={`text-4xl font-bold ${r.profit < 0 ? "text-destructive" : ""}`}>{taka(r.profit)}</CardTitle>
                <CardDescription>{num(r.orders)} orders delivered. You spent {taka(r.purchased)} on purchases in this period. Fruit still in stock is not counted as a cost.</CardDescription>
              </CardHeader>
            </Card>
            {r.missingCost > 0 && <p role="alert" className="border-l-4 border-brand bg-muted p-3">{num(r.missingCost)} sold items have no cost, so the real profit is lower. Set the cost in Daily rates, or on the custom order.</p>}
            <div className="grid gap-3 lg:grid-cols-2">
              <Lines title="Money in" labels={INCOME} values={r.income} />
              <Lines title="Costs" labels={SPENT} values={r.spent} />
            </div>
            {r.fruits.length > 0 && (
              <section>
                <h2 className="mb-2 font-semibold">By fruit</h2>
                <Table>
                  <TableHeader><TableRow><TableHead>Fruit</TableHead><TableHead>Sold</TableHead><TableHead>Sales</TableHead><TableHead>Cost</TableHead><TableHead>Wastage</TableHead><TableHead>Profit</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {r.fruits.map((f) => (
                      <TableRow key={f.name}>
                        <TableCell className="font-medium">{f.name}</TableCell>
                        <TableCell>{qty(f.quantity, f.unit)}</TableCell>
                        <TableCell>{taka(f.sales)}</TableCell>
                        <TableCell>{taka(f.cost)}</TableCell>
                        <TableCell>{taka(f.waste)}</TableCell>
                        <TableCell className={f.profit < 0 ? "font-semibold text-destructive" : "font-semibold"}>{taka(f.profit)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            )}
          </>
        )}
      </Loadable>
    </>
  );
}
