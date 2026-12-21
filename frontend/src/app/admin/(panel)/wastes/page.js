"use client";

import { Crud } from "@/components/admin/crud";
import { useAdmin, useIsOwner } from "@/components/admin/shared";
import { SelectField, TextField } from "@/components/form-fields";
import { day, qty, taka, today } from "@/lib/format";

export default function Wastes() {
  const isOwner = useIsOwner();
  const stock = useAdmin("stock");
  const options = Object.fromEntries((stock.data ?? []).filter((p) => Number(p.stock) > 0).map((p) => [p.id, `${p.name} (${qty(p.stock, p.unit)} in stock)`]));
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Fruit that went bad or was damaged. It comes off the stock and counts against profit.</p>
      <Crud
        path="wastes"
        noun="wastage"
        paged
        canEdit={false}
        canDelete={isOwner}
        empty={{ date: today(), productId: null, quantity: "", reason: "" }}
        nameOf={(w) => `${w.productName}, ${qty(w.quantity, w.unit)}`}
        columns={[
          ["Date", (w) => day(w.date)],
          ["Fruit", (w) => w.productName],
          ["Amount", (w) => qty(w.quantity, w.unit)],
          ...(isOwner ? [["Loss", (w) => taka(w.cost)]] : []),
          ["Reason", (w) => w.reason],
        ]}
        fields={(control) => (
          <>
            <TextField control={control} name="date" label="Date" type="date" required />
            <SelectField control={control} name="productId" label="Fruit" options={options} placeholder="Choose a fruit" />
            <TextField control={control} name="quantity" label="Amount (kg, dozen or pieces)" type="number" min="0.001" step="0.001" inputMode="decimal" required />
            <TextField control={control} name="reason" label="Reason" placeholder="পচা, থেঁতলানো" />
          </>
        )}
      />
    </>
  );
}
