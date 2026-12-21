"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { today } from "@/lib/format";

const monthStart = (d) => `${d.slice(0, 7)}-01`;
const lastMonthEnd = () => new Date(Date.parse(monthStart(today())) - 86_400_000).toISOString().slice(0, 10);
export const PERIODS = {
  Today: () => ({ from: today(), to: today() }),
  "Last 7 days": () => ({ from: today(-6), to: today() }),
  "This month": () => ({ from: monthStart(today()), to: today() }),
  "Last month": () => ({ from: monthStart(lastMonthEnd()), to: lastMonthEnd() }),
};

export function PeriodPicker({ range, onChange }) {
  const set = (key) => (e) => e.target.value && onChange({ ...range, [key]: e.target.value });
  return (
    <div className="flex flex-wrap items-center gap-2">
      {Object.entries(PERIODS).map(([label, get]) => {
        const p = get();
        const active = p.from === range.from && p.to === range.to;
        return <Button key={label} variant={active ? "default" : "outline"} aria-pressed={active} onClick={() => onChange(p)}>{label}</Button>;
      })}
      <Input type="date" aria-label="From" value={range.from} onChange={set("from")} className="h-9 w-40" />
      <Input type="date" aria-label="To" value={range.to} onChange={set("to")} className="h-9 w-40" />
    </div>
  );
}
