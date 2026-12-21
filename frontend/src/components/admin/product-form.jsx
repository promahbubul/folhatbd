"use client";

import { Plus, Trash2, X } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ImageInput } from "@/components/admin/image-input";
import { categoryOptions, useSave } from "@/components/admin/shared";
import { OptionSelect, SelectField, SwitchField, TextField } from "@/components/form-fields";
import { FruitImage } from "@/components/shop/fruit-image";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";

const emptyVariant = { label: "১ কেজি", size: 1, price: "", comparePrice: "", isActive: true };

function ImagesField({ value, onChange }) {
  return (
    <Field>
      <FieldLabel htmlFor="images">Photos (the first one shows in lists)</FieldLabel>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((url) => (
            <div key={url} className="relative">
              <FruitImage src={url} alt="" className="size-20 rounded-lg" />
              <Button type="button" size="icon-xs" variant="outline" aria-label="Remove photo" className="absolute top-1 right-1" onClick={() => onChange(value.filter((u) => u !== url))}><X /></Button>
            </div>
          ))}
        </div>
      )}
      <ImageInput id="images" max={8 - value.length} onUploaded={(urls) => onChange([...value, ...urls])} />
    </Field>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function MonthsField({ value, onChange }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">Months in season</legend>
      <p className="text-sm text-muted-foreground">Used for &quot;In season now&quot;. Leave empty if it is sold all year.</p>
      <div className="flex flex-wrap gap-1.5">
        {MONTHS.map((label, i) => {
          const on = value.includes(i + 1);
          return <Button key={label} type="button" size="sm" variant={on ? "default" : "outline"} aria-pressed={on} onClick={() => onChange(on ? value.filter((m) => m !== i + 1) : [...value, i + 1])}>{label}</Button>;
        })}
      </div>
    </fieldset>
  );
}

function ComboFields({ control, product, products }) {
  const { fields, append, remove } = useFieldArray({ control, name: "components", keyName: "key" });
  const rows = useWatch({ control, name: "components" });
  // কম্বোর ভেতরে শুধু একক ফল যায়
  const fruits = products.filter((p) => p.id !== product?.id && !p.components.length);
  const options = Object.fromEntries(fruits.map((p) => [p.id, p.name]));
  const unitOf = (id) => fruits.find((p) => p.id === Number(id))?.unit;
  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">Combo (optional)</legend>
      <p className="text-sm text-muted-foreground">Add the fruits that go into one pack of size 1. Then stock and cost come from those fruits, and the stock and cost of this pack itself are not used.</p>
      {fields.map((f, i) => (
        <div key={f.key} className="grid grid-cols-[1fr_7rem_auto] items-end gap-2">
          <SelectField control={control} name={`components.${i}.componentId`} label="Fruit" options={options} placeholder="Choose a fruit" />
          <TextField control={control} name={`components.${i}.quantity`} label={`Amount${unitOf(rows[i]?.componentId) ? ` (${unitOf(rows[i].componentId)})` : ""}`} type="number" inputMode="decimal" min="0.001" step="0.001" required />
          <Button type="button" variant="ghost" size="icon" aria-label="Remove this fruit from the combo" onClick={() => remove(i)}><Trash2 /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => append({ componentId: "", quantity: 1 })}><Plus /> Add fruit to combo</Button>
    </fieldset>
  );
}

export function ProductForm({ product, categories, products, onDone }) {
  const { control, handleSubmit } = useForm({
    defaultValues: product
      ? { ...product, months: product.months ?? [], images: product.images.map((i) => i.url), variants: product.variants.map((v) => ({ ...v, size: Number(v.size) })), components: product.components.map((c) => ({ componentId: String(c.componentId), quantity: Number(c.quantity) })) }
      : { name: "", slug: "", origin: "", description: "", storageTips: "", taste: "", season: "", months: [], categoryId: categories[0]?.id, unit: "কেজি", stock: 0, unitCost: 0, preorder: false, isActive: true, isFeatured: false, images: [], variants: [emptyVariant], components: [] },
  });
  // keyName না বদলালে useFieldArray আমাদের variant id মুছে দিত
  const { fields, append, remove } = useFieldArray({ control, name: "variants", keyName: "key" });
  const save = useSave(
    (v) => {
      const body = { ...v, variants: v.variants.map((x) => ({ ...x, comparePrice: x.comparePrice || null })) };
      return product ? api.put(`/admin/products/${product.id}`, body) : api.post("/admin/products", body);
    },
    { onSuccess: onDone },
  );
  const number = { type: "number", min: "0", inputMode: "numeric" };
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={control} name="name" label="Fruit name (Bangla)" required />
          <TextField control={control} name="slug" label="Link name (English)" placeholder="fuji-apple" pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and hyphens" required />
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="categoryId">Category</FieldLabel>
                <OptionSelect id="categoryId" options={categoryOptions(categories)} value={String(field.value)} onChange={(v) => field.onChange(Number(v))} className="w-full" />
              </Field>
            )}
          />
          <TextField control={control} name="origin" label="Origin" placeholder="রাজশাহী" />
          <TextField control={control} name="unit" label="Bought and counted in" placeholder="কেজি" description="For example কেজি, ডজন or টি" required />
          {!product && (
            <div className="grid grid-cols-2 gap-3">
              <TextField control={control} name="stock" label="Stock now" {...number} step="0.001" />
              <TextField control={control} name="unitCost" label="Cost of one" {...number} step="0.01" />
            </div>
          )}
        </div>
        <fieldset className="space-y-3">
          <legend className="font-medium">Packs and prices</legend>
          <p className="text-sm text-muted-foreground">Size is how much of the stock one pack uses. For fruit counted in কেজি, a 500 gram pack is 0.5. Price 0 shows &quot;Price on request&quot; and can&apos;t be bought.</p>
          {fields.map((f, i) => (
            <div key={f.key} className="space-y-3 rounded-lg border p-3">
              <div className="flex items-end gap-2">
                <TextField control={control} name={`variants.${i}.label`} label="Pack name" required />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove this pack" disabled={fields.length === 1} onClick={() => remove(i)}><Trash2 /></Button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <TextField control={control} name={`variants.${i}.size`} label="Size" required {...number} inputMode="decimal" min="0.001" step="0.001" />
                <TextField control={control} name={`variants.${i}.price`} label="Price" required {...number} />
                <TextField control={control} name={`variants.${i}.comparePrice`} label="Old price" {...number} />
              </div>
              <SwitchField control={control} name={`variants.${i}.isActive`} label="On sale" />
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => append({ ...emptyVariant, label: "" })}><Plus /> Add pack</Button>
        </fieldset>
        <ComboFields control={control} product={product} products={products} />
        <Controller control={control} name="images" render={({ field }) => <ImagesField value={field.value} onChange={field.onChange} />} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={control} name="taste" label="Taste" placeholder="মিষ্টি ও রসালো" />
          <TextField control={control} name="season" label="Season" placeholder="মে থেকে জুলাই" />
        </div>
        <Controller control={control} name="months" render={({ field }) => <MonthsField value={field.value} onChange={field.onChange} />} />
        <TextField control={control} name="description" label="Description" multiline rows={3} />
        <TextField control={control} name="storageTips" label="Storage" multiline rows={2} />
        <SwitchField control={control} name="isActive" label="Show on site" />
        <SwitchField control={control} name="isFeatured" label="Show in today's rates" />
        <SwitchField control={control} name="preorder" label="Take orders without stock, then buy (see Buying list)" />
        <Button type="submit" size="lg" disabled={save.isPending}>{save.isPending && <Spinner />} Save</Button>
      </FieldGroup>
    </form>
  );
}
