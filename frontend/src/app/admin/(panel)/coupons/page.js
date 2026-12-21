"use client";

import { useWatch } from "react-hook-form";
import { Crud } from "@/components/admin/crud";
import { SelectField, SwitchField, TextField } from "@/components/form-fields";
import { day, num, taka } from "@/lib/format";

const TYPES = { PERCENT: "Percent off", FIXED: "Fixed amount off", FREE_DELIVERY: "Free delivery" };
const dateOnly = (d) => d?.slice(0, 10) ?? "";

const benefit = (c) => {
  if (c.type === "FREE_DELIVERY") return TYPES.FREE_DELIVERY;
  if (c.type === "FIXED") return `${taka(c.value)} off`;
  return `${c.value}% off${c.maxDiscount ? `, up to ${taka(c.maxDiscount)}` : ""}`;
};
const period = ({ startsOn, endsOn }) => {
  if (!startsOn && !endsOn) return "Always";
  return [startsOn && `from ${day(startsOn)}`, endsOn && `until ${day(endsOn)}`].filter(Boolean).join(" ");
};

function Fields({ control }) {
  const type = useWatch({ control, name: "type" });
  return (
    <>
      <TextField control={control} name="code" label="Code" placeholder="EID10" description="English letters and numbers. Customers type this at checkout." className="uppercase" required />
      <SelectField control={control} name="type" label="What it gives" options={TYPES} />
      {type !== "FREE_DELIVERY" && (
        <div className="grid grid-cols-2 gap-4">
          <TextField control={control} name="value" label={type === "PERCENT" ? "Percent (%)" : "Amount (৳)"} type="number" min="1" max={type === "PERCENT" ? "100" : undefined} required />
          {type === "PERCENT" && <TextField control={control} name="maxDiscount" label="Most it can take off (৳)" type="number" min="0" placeholder="No limit" />}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <TextField control={control} name="minOrder" label="Smallest order (৳)" type="number" min="0" />
        <TextField control={control} name="usageLimit" label="How many orders can use it" type="number" min="1" placeholder="No limit" />
        <TextField control={control} name="startsOn" label="First day (optional)" type="date" />
        <TextField control={control} name="endsOn" label="Last day (optional)" type="date" />
      </div>
      <SwitchField control={control} name="oncePerPhone" label="Once per mobile number" />
      <SwitchField control={control} name="isActive" label="Working now" />
    </>
  );
}

export default function Coupons() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Discounts come out of your profit, and the reports count them. Cancelled orders give the coupon back.</p>
      <Crud
        path="coupons"
        noun="coupon"
        empty={{ code: "", type: "PERCENT", value: "", minOrder: 0, maxDiscount: "", usageLimit: "", oncePerPhone: true, startsOn: "", endsOn: "", isActive: true }}
        toForm={(c) => ({ ...c, startsOn: dateOnly(c.startsOn), endsOn: dateOnly(c.endsOn) })}
        toBody={(v) => ({ ...v, value: v.type === "FREE_DELIVERY" ? 0 : v.value, maxDiscount: v.type === "PERCENT" ? v.maxDiscount : null, minOrder: v.minOrder || 0 })}
        nameOf={(c) => c.code}
        columns={[
          ["Code", (c) => <span className="font-semibold">{c.code}</span>],
          ["Gives", benefit],
          ["Smallest order", (c) => (c.minOrder ? taka(c.minOrder) : "Any")],
          ["Used", (c) => (c.usageLimit ? `${num(c.usedCount)} of ${num(c.usageLimit)}` : num(c.usedCount))],
          ["Dates", period],
        ]}
        fields={(control) => <Fields control={control} />}
      />
    </>
  );
}
