"use client";

import { useWatch } from "react-hook-form";
import { Crud } from "@/components/admin/crud";
import { useAdmin } from "@/components/admin/shared";
import { SelectField, TextField } from "@/components/form-fields";
import { day, EXPENSES, taka, today } from "@/lib/format";

// নাম হুবহু মিললেই অ্যাডের রিপোর্টে খরচটা ঠিক জায়গায় বসে, তাই আসা নামগুলো দেখানো হয়
function CampaignField({ control }) {
  const category = useWatch({ control, name: "category" });
  const campaigns = useAdmin("campaigns");
  if (category !== "ADS") return null;
  return (
    <>
      <TextField control={control} name="campaign" label="Campaign name (optional)" list="campaigns" autoComplete="off" description="The same name as in Facebook Ads Manager. Ad results uses it to work out the profit of each ad." />
      <datalist id="campaigns">{campaigns.data?.map((c) => <option key={c} value={c} />)}</datalist>
    </>
  );
}

export default function Expenses() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Ads, delivery, packaging and staff costs. Fruit and its transport go in Purchases.</p>
      <Crud
        path="expenses"
        noun="expense"
        paged
        empty={{ date: today(), category: "ADS", amount: "", campaign: "", note: "" }}
        toForm={(e) => ({ ...e, date: e.date.slice(0, 10) })}
        toBody={(e) => ({ ...e, campaign: e.category === "ADS" ? e.campaign : null })}
        nameOf={(e) => `${EXPENSES[e.category]}, ${taka(e.amount)}`}
        columns={[["Date", (e) => day(e.date)], ["Type", (e) => EXPENSES[e.category]], ["Amount", (e) => taka(e.amount)], ["Campaign", (e) => e.campaign], ["Note", (e) => e.note]]}
        fields={(control) => (
          <>
            <TextField control={control} name="date" label="Date" type="date" required />
            <SelectField control={control} name="category" label="Type" options={EXPENSES} />
            <TextField control={control} name="amount" label="Amount (৳)" type="number" min="1" required />
            <CampaignField control={control} />
            <TextField control={control} name="note" label="Note" />
          </>
        )}
      />
    </>
  );
}
