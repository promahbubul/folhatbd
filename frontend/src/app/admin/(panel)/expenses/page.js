"use client";

import { Crud } from "@/components/admin/crud";
import { SelectField, TextField } from "@/components/form-fields";
import { day, EXPENSES, taka, today } from "@/lib/format";

export default function Expenses() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Ads, delivery, packaging and staff costs. Fruit and its transport go in Purchases.</p>
      <Crud
        path="expenses"
        noun="expense"
        paged
        empty={{ date: today(), category: "ADS", amount: "", note: "" }}
        toForm={(e) => ({ ...e, date: e.date.slice(0, 10) })}
        nameOf={(e) => `${EXPENSES[e.category]}, ${taka(e.amount)}`}
        columns={[["Date", (e) => day(e.date)], ["Type", (e) => EXPENSES[e.category]], ["Amount", (e) => taka(e.amount)], ["Note", (e) => e.note]]}
        fields={(control) => (
          <>
            <TextField control={control} name="date" label="Date" type="date" required />
            <SelectField control={control} name="category" label="Type" options={EXPENSES} />
            <TextField control={control} name="amount" label="Amount (৳)" type="number" min="1" required />
            <TextField control={control} name="note" label="Note" />
          </>
        )}
      />
    </>
  );
}
