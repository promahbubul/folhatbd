"use client";

import { useWatch } from "react-hook-form";
import { Crud } from "@/components/admin/crud";
import { SelectField, SwitchField, TextField } from "@/components/form-fields";
import { ACCOUNT_TYPES, PAYMENT } from "@/lib/format";

const { COD: _, ...TYPES } = PAYMENT;

function Fields({ control }) {
  const bank = useWatch({ control, name: "type" }) === "BANK";
  return (
    <>
      <SelectField control={control} name="type" label="Method" options={TYPES} />
      {bank ? (
        <TextField control={control} name="bankName" label="Bank name" required />
      ) : (
        <SelectField control={control} name="accountType" label="Account type" options={ACCOUNT_TYPES} />
      )}
      <TextField control={control} name="number" label="Account number" inputMode="numeric" description="Check every digit. Customers send money to this number." required />
      <TextField control={control} name="accountName" label={bank ? "Account name" : "Account name (optional)"} required={bank} />
      {bank && <TextField control={control} name="branch" label="Branch (optional)" />}
      {bank && <TextField control={control} name="routing" label="Routing number (optional)" inputMode="numeric" />}
      <TextField control={control} name="instructions" label="Extra note for customers (Bangla, optional)" multiline rows={2} />
      <TextField control={control} name="sortOrder" label="Order (lowest first)" type="number" />
      <SwitchField control={control} name="isActive" label="Show on site" />
    </>
  );
}

export default function PaymentMethods() {
  return (
    <>
      <p className="max-w-prose text-muted-foreground">Customers send money to these accounts themselves and give the transaction ID. Check it in your account, then confirm it on the order. Cash on delivery is always available.</p>
      <Crud
        path="payment-methods"
        noun="account"
        empty={{ type: "BKASH", accountType: "PERSONAL", number: "", accountName: "", bankName: "", branch: "", routing: "", instructions: "", sortOrder: 0, isActive: true }}
        toForm={(m) => ({ ...m, accountType: m.accountType ?? "PERSONAL" })}
        nameOf={(m) => `${m.bankName ?? PAYMENT[m.type]} ${m.number}`}
        columns={[["Method", (m) => m.bankName ?? PAYMENT[m.type]], ["Number", (m) => m.number], ["Type", (m) => ACCOUNT_TYPES[m.accountType] ?? "Bank account"], ["Name", (m) => m.accountName]]}
        fields={(control) => <Fields control={control} />}
      />
    </>
  );
}
