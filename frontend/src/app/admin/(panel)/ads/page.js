"use client";

import { useState } from "react";
import { PeriodPicker, PERIODS } from "@/components/admin/period-picker";
import { Loadable, useAdmin } from "@/components/admin/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { num, taka } from "@/lib/format";

const campaignName = (r) => r.campaign ?? (r.source ? `${r.source} (no campaign name)` : "Direct, no ad");

function Results({ first, rows, nameOf, spend }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {[first, "Orders", "Delivered", "Cancelled", "Waiting", "Sales", "Profit on fruit", ...(spend ? ["Ad cost", "Left after ads"] : [])].map((h, i) => <TableHead key={h} className={i ? "text-right" : ""}>{h}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={nameOf(r)}>
            <TableCell className="font-medium whitespace-normal">{nameOf(r)}</TableCell>
            {[num(r.placed), num(r.delivered), num(r.cancelled), num(r.open), taka(r.sales), taka(r.profit), ...(spend ? [taka(r.spend)] : [])].map((v, i) => <TableCell key={i} className="text-right tabular-nums">{v}</TableCell>)}
            {spend && <TableCell className={`text-right font-semibold tabular-nums ${r.net < 0 ? "text-destructive" : ""}`}>{taka(r.net)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function Ads() {
  const [range, setRange] = useState(PERIODS["Last 7 days"]);
  const query = useAdmin("ads", range);
  return (
    <>
      <PeriodPicker range={range} onChange={setRange} />
      <p className="max-w-prose text-muted-foreground">Orders placed in this period. Sales and profit count only what was delivered, after coupon discounts, so recent days grow as orders arrive. Write each ad&apos;s cost in Expenses with its campaign name.</p>
      <Loadable query={query}>
        {(r) => (
          <>
            {r.unmatchedSpend > 0 && <p role="alert" className="border-l-4 border-brand bg-muted p-3">{taka(r.unmatchedSpend)} of ad cost has no campaign name, so it isn&apos;t counted against any ad below. Add the name in Expenses.</p>}
            <section>
              <h2 className="mb-2 font-semibold">By campaign</h2>
              {r.campaigns.length ? <Results first="Campaign" rows={r.campaigns} nameOf={campaignName} spend /> : <p className="py-6 text-muted-foreground">No orders in this period</p>}
            </section>
            {r.landings.length > 0 && (
              <section>
                <h2 className="mb-2 font-semibold">By ad page</h2>
                <Results first="Page" rows={r.landings} nameOf={(l) => `/l/${l.landing}`} />
              </section>
            )}
          </>
        )}
      </Loadable>
    </>
  );
}
