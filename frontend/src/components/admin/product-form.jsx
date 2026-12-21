"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSave } from "@/components/admin/shared";
import { OptionSelect, SwitchField, TextField } from "@/components/form-fields";
import { FruitImage } from "@/components/shop/fruit-image";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";

const emptyVariant = { label: "১ কেজি", price: "", comparePrice: "", costPrice: "", stock: "", isActive: true };

function ImagesField({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const upload = async (e) => {
    const files = [...e.target.files].slice(0, 8 - value.length);
    e.target.value = "";
    setUploading(true);
    const urls = [];
    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", file);
        urls.push((await api.post("/admin/uploads", body)).url);
      }
    } catch (err) {
      toast.error(err.message);
    }
    onChange([...value, ...urls]);
    setUploading(false);
  };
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
      <Input id="images" type="file" accept="image/*" multiple disabled={uploading || value.length >= 8} onChange={upload} />
      {uploading && <p className="flex items-center gap-2 text-sm"><Spinner /> Uploading</p>}
    </Field>
  );
}

export function ProductForm({ product, categories, onDone }) {
  const { control, handleSubmit } = useForm({
    defaultValues: product
      ? { ...product, images: product.images.map((i) => i.url) }
      : { name: "", slug: "", origin: "", description: "", storageTips: "", categoryId: categories[0]?.id, isActive: true, isFeatured: false, images: [], variants: [emptyVariant] },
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
                <OptionSelect id="categoryId" options={Object.fromEntries(categories.map((c) => [c.id, c.name]))} value={String(field.value)} onChange={(v) => field.onChange(Number(v))} className="w-full" />
              </Field>
            )}
          />
          <TextField control={control} name="origin" label="Origin" placeholder="রাজশাহী" />
        </div>
        <fieldset className="space-y-3">
          <legend className="font-medium">Weights and prices</legend>
          {fields.map((f, i) => (
            <div key={f.key} className="space-y-3 rounded-lg border p-3">
              <div className="flex items-end gap-2">
                <TextField control={control} name={`variants.${i}.label`} label="Weight" required />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove this weight" disabled={fields.length === 1} onClick={() => remove(i)}><Trash2 /></Button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <TextField control={control} name={`variants.${i}.costPrice`} label="Cost" required {...number} />
                <TextField control={control} name={`variants.${i}.price`} label="Price" required {...number} min="1" />
                <TextField control={control} name={`variants.${i}.comparePrice`} label="Old price" {...number} />
                <TextField control={control} name={`variants.${i}.stock`} label="Stock" required {...number} />
              </div>
              <SwitchField control={control} name={`variants.${i}.isActive`} label="On sale" />
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => append({ ...emptyVariant, label: "" })}><Plus /> Add weight</Button>
        </fieldset>
        <Controller control={control} name="images" render={({ field }) => <ImagesField value={field.value} onChange={field.onChange} />} />
        <TextField control={control} name="description" label="Description" multiline rows={3} />
        <TextField control={control} name="storageTips" label="Storage" multiline rows={2} />
        <SwitchField control={control} name="isActive" label="Show on site" />
        <SwitchField control={control} name="isFeatured" label="Show in today's rates" />
        <Button type="submit" size="lg" disabled={save.isPending}>{save.isPending && <Spinner />} Save</Button>
      </FieldGroup>
    </form>
  );
}
