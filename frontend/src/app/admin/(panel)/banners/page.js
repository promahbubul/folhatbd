"use client";

import { Controller } from "react-hook-form";
import { Crud } from "@/components/admin/crud";
import { ImageInput } from "@/components/admin/image-input";
import { SwitchField, TextField } from "@/components/form-fields";
import { FruitImage } from "@/components/shop/fruit-image";
import { Field, FieldLabel } from "@/components/ui/field";

export default function Banners() {
  return (
    <Crud
      path="banners"
      noun="banner"
      empty={{ title: "", subtitle: "", buttonText: "Shop now", link: "/products", image: "", sortOrder: 0, isActive: true }}
      nameOf={(b) => b.title}
      columns={[["Photo", (b) => <FruitImage src={b.image} alt="" className="aspect-video w-28" />], ["Title", (b) => b.title], ["Order", (b) => b.sortOrder]]}
      fields={(control) => (
        <>
          <Controller
            control={control}
            name="image"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="image">Photo (wide works best, 1600 × 950)</FieldLabel>
                {field.value && <FruitImage src={field.value} alt="" className="aspect-video w-full max-w-sm" />}
                <ImageInput id="image" kind="banner" onUploaded={([url]) => field.onChange(url)} />
              </Field>
            )}
          />
          <TextField control={control} name="title" label="Title" required />
          <TextField control={control} name="subtitle" label="Subtitle" />
          <div className="grid grid-cols-2 gap-4">
            <TextField control={control} name="buttonText" label="Button text" required />
            <TextField control={control} name="link" label="Button link" placeholder="/offers" required />
          </div>
          <TextField control={control} name="sortOrder" label="Order (lowest first)" type="number" />
          <SwitchField control={control} name="isActive" label="Show on site" />
        </>
      )}
    />
  );
}
