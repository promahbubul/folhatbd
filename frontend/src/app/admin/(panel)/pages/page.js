"use client";

import { Crud } from "@/components/admin/crud";
import { SwitchField, TextField } from "@/components/form-fields";

export default function Pages() {
  return (
    <Crud
      path="pages"
      noun="page"
      nameOf={(p) => p.title}
      columns={[["Title", (p) => p.title], ["Link", (p) => `/${p.slug}`]]}
      fields={(control) => (
        <>
          <TextField control={control} name="title" label="Title" required />
          <TextField control={control} name="description" label="Short description" multiline rows={2} />
          <TextField control={control} name="body" label="Page text" multiline rows={16} required description="Start a line with ## for a heading, or - for a list. Put **stars** around bold text." />
          <SwitchField control={control} name="isActive" label="Show on site" />
        </>
      )}
    />
  );
}
