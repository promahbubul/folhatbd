"use client";

import { Crud } from "@/components/admin/crud";
import { SelectField, SwitchField, TextField } from "@/components/form-fields";
import { taka, ZONES } from "@/lib/format";

export default function Areas() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Add only the areas whose charge differs from the usual one in Settings. Customers can pick them at checkout.</p>
      <Crud
        path="areas"
        noun="area"
        empty={{ name: "", zone: "INSIDE_DHAKA", charge: "", sortOrder: 0, isActive: true }}
        nameOf={(a) => a.name}
        columns={[["Area", (a) => a.name], ["Zone", (a) => ZONES[a.zone]], ["Charge", (a) => taka(a.charge)]]}
        fields={(control) => (
          <>
            <TextField control={control} name="name" label="Area name (Bangla)" placeholder="উত্তরা" required />
            <SelectField control={control} name="zone" label="Zone" options={ZONES} />
            <TextField control={control} name="charge" label="Delivery charge (৳)" type="number" min="0" required />
            <TextField control={control} name="sortOrder" label="Order (lowest first)" type="number" />
            <SwitchField control={control} name="isActive" label="Show on site" />
          </>
        )}
      />
    </>
  );
}
