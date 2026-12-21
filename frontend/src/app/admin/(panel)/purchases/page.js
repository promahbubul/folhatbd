"use client";

import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useWatch } from "react-hook-form";
import { Crud } from "@/components/admin/crud";
import { useAdmin } from "@/components/admin/shared";
import { SelectField, TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { day, qty, taka, today } from "@/lib/format";

const emptyItem = { productId: null, quantity: "", total: "" };

function PurchaseFields({ control }) {
  const stock = useAdmin("stock");
  const suppliers = useAdmin("suppliers");
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" });
  const transport = Number(useWatch({ control, name: "transport" }) || 0);
  const products = stock.data ?? [];
  const options = Object.fromEntries(products.map((p) => [p.id, `${p.name}${p.isActive ? "" : " (hidden)"}`]));
  const unitOf = (i) => products.find((p) => String(p.id) === String(i?.productId))?.unit;
  const total = items.reduce((n, i) => n + Number(i.total || 0), 0);
  const perUnit = (i) => {
    if (!unitOf(i) || !(i.quantity > 0) || !(i.total > 0)) return null;
    const cost = Number(i.total) * (1 + transport / total); // সার্ভারের মতোই ভাড়া দামের অনুপাতে ভাগ
    return `${taka(Math.round((cost / i.quantity) * 100) / 100)} per ${unitOf(i)} with transport`;
  };
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField control={control} name="date" label="Date" type="date" required />
        <TextField control={control} name="supplier" label="Bought from" list="suppliers" required />
        <TextField control={control} name="transport" label="Transport (৳)" type="number" min="0" />
      </div>
      <datalist id="suppliers">{suppliers.data?.map((name) => <option key={name} value={name} />)}</datalist>
      <fieldset className="space-y-3">
        <legend className="font-medium">Fruits</legend>
        {fields.map((f, i) => (
          <div key={f.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex items-end gap-2">
              <SelectField control={control} name={`items.${i}.productId`} label="Fruit" options={options} placeholder="Choose a fruit" />
              <Button type="button" variant="ghost" size="icon" aria-label="Remove this fruit" disabled={fields.length === 1} onClick={() => remove(i)}><Trash2 /></Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TextField control={control} name={`items.${i}.quantity`} label={`Amount (${unitOf(items[i]) ?? "kg, dozen or pieces"})`} type="number" min="0.001" step="0.001" inputMode="decimal" required />
              <TextField control={control} name={`items.${i}.total`} label="Total paid (৳)" type="number" min="1" inputMode="numeric" required />
            </div>
            {items[i] && perUnit(items[i]) && <p className="text-sm text-muted-foreground">{perUnit(items[i])}</p>}
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => append(emptyItem)}><Plus /> Add fruit</Button>
      </fieldset>
      <TextField control={control} name="note" label="Note" />
      <p className="flex justify-between border-t pt-3 text-lg font-bold"><span>Total</span><span>{taka(total + transport)}</span></p>
    </>
  );
}

export default function Purchases() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Saving a purchase adds the fruit to stock and updates its average cost. To fix a mistake, delete it and enter it again.</p>
      <Crud
        path="purchases"
        noun="purchase"
        paged
        canEdit={false}
        empty={{ date: today(), supplier: "", transport: 0, note: "", items: [emptyItem] }}
        nameOf={(p) => `${p.supplier}, ${taka(p.total + p.transport)}`}
        columns={[
          ["Date", (p) => day(p.date)],
          ["Bought from", (p) => <>{p.supplier}{p.note && <span className="block text-muted-foreground">{p.note}</span>}</>],
          ["Fruits", (p) => p.items.map((i) => <span key={i.id} className="block">{i.productName}, {qty(i.quantity, i.unit)}: {taka(i.total)}</span>)],
          ["Transport", (p) => taka(p.transport)],
          ["Total", (p) => <span className="font-semibold">{taka(p.total + p.transport)}</span>],
        ]}
        fields={(control) => <PurchaseFields control={control} />}
      />
    </>
  );
}
