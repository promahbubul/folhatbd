"use client";

import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Loadable, useAdmin } from "@/components/admin/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { num, qty, shortDate, taka } from "@/lib/format";
import { cn } from "@/lib/utils";

// alert: কাজ বাকি থাকলে লাল দাগে আলাদা করে দেখায়
function Stat({ label, value, note, href, alert }) {
  const card = (
    <Card className={cn(href && "h-full transition-colors hover:border-primary", alert && "border-l-4 border-l-primary")}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={cn("text-3xl font-bold tabular-nums", alert && "text-primary")}>{value}</CardTitle>
        {note && <CardDescription>{note}</CardDescription>}
      </CardHeader>
    </Card>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="text-muted-foreground">{shortDate(d.date)}</p>
      <p className="font-semibold">Sales {taka(d.sales)}</p>
      <p>Profit {taka(d.profit)}</p>
      <p>Orders {num(d.orders)}</p>
    </div>
  );
}

export default function Dashboard() {
  const query = useAdmin("stats");
  return (
    <Loadable query={query}>
      {(s) => (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="New orders" value={num(s.newOrders)} alert={s.newOrders > 0} note="Waiting to be confirmed" href="/admin/orders" />
            <Stat label="Payments to check" value={num(s.paymentsToCheck)} alert={s.paymentsToCheck > 0} note="Transaction ID given" href="/admin/orders?status=PAYMENT" />
            <Stat label="New custom orders" value={num(s.newCustomOrders)} alert={s.newCustomOrders > 0} note="Waiting for a price" href="/admin/custom-orders" />
            <Stat label="Unread messages" value={num(s.unreadMessages)} alert={s.unreadMessages > 0} note="From the contact page" href="/admin/messages" />
            <Stat label="Unfinished orders" value={num(s.openLeads)} alert={s.openLeads > 0} note="Not called yet" href="/admin/leads" />
            <Stat label="New reviews" value={num(s.newReviews)} alert={s.newReviews > 0} note="Waiting for your check" href="/admin/reviews" />
            <Stat label="Orders today" value={num(s.ordersToday)} note="Without cancelled orders" />
            {s.month && <Stat label="Sales, 30 days" value={taka(s.month.sales)} note={`${taka(s.today.sales)} delivered today`} />}
            {s.month && <Stat label="Profit on fruit, 30 days" value={taka(s.month.profit)} note="Before wastage and expenses" href="/admin/report" />}
          </div>
          {s.chart && <Card>
            <CardHeader>
              <CardTitle>Daily sales, last 30 days</CardTitle>
              <CardDescription>By delivery date, after coupon discounts, without delivery charge</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={s.chart} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                    <YAxis tickFormatter={taka} tickLine={false} axisLine={false} width={64} allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="sales" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <details>
                <summary className="cursor-pointer text-sm text-muted-foreground">View as table</summary>
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Orders</TableHead><TableHead>Sales</TableHead><TableHead>Profit</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {s.chart.toReversed().map((d) => <TableRow key={d.date}><TableCell>{shortDate(d.date)}</TableCell><TableCell>{num(d.orders)}</TableCell><TableCell>{taka(d.sales)}</TableCell><TableCell>{taka(d.profit)}</TableCell></TableRow>)}
                  </TableBody>
                </Table>
              </details>
            </CardContent>
          </Card>}
          <div className="grid gap-3 lg:grid-cols-2">
            {s.sources && <Card>
              <CardHeader><CardTitle>Where orders come from</CardTitle><CardDescription>Last 30 days, without cancelled orders</CardDescription></CardHeader>
              <CardContent>
                {s.sources.length ? s.sources.map((x) => <p key={x.source} className="flex justify-between border-b py-2 last:border-0"><span>{x.source}</span><span className="font-semibold">{num(x.count)}</span></p>) : <p className="text-muted-foreground">No orders yet</p>}
              </CardContent>
            </Card>}
            <Card>
              <CardHeader><CardTitle>Low stock</CardTitle><CardDescription>5 or fewer left (kg, dozen or pieces)</CardDescription></CardHeader>
              <CardContent>
                {s.lowStock.length ? s.lowStock.map((v) => <p key={v.id} className="flex justify-between border-b py-2 last:border-0"><span>{v.name}</span><span className="font-semibold">{qty(v.stock, v.unit)}</span></p>) : <p className="text-muted-foreground">Everything is in stock</p>}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </Loadable>
  );
}
