import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";

export function Quantity({ value, onChange, max = 100 }) {
  return (
    <div className="inline-flex items-center rounded-lg border bg-card">
      <Button variant="ghost" size="icon-lg" aria-label="Decrease" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus /></Button>
      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{num(value)}</span>
      <Button variant="ghost" size="icon-lg" aria-label="Increase" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus /></Button>
    </div>
  );
}
