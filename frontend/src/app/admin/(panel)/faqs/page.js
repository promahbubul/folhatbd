"use client";

import { Crud } from "@/components/admin/crud";
import { SwitchField, TextField } from "@/components/form-fields";

export default function Faqs() {
  return (
    <Crud
      path="faqs"
      noun="question"
      empty={{ question: "", answer: "", sortOrder: 0, isActive: true }}
      nameOf={(f) => f.question}
      columns={[["Question", (f) => f.question], ["Order", (f) => f.sortOrder]]}
      fields={(control) => (
        <>
          <TextField control={control} name="question" label="Question" required />
          <TextField control={control} name="answer" label="Answer" multiline rows={5} required />
          <TextField control={control} name="sortOrder" label="Order (lowest first, the first 5 show on the home page)" type="number" />
          <SwitchField control={control} name="isActive" label="Show on site" />
        </>
      )}
    />
  );
}
