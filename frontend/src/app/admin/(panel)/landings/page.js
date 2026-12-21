"use client";

import { Copy, ExternalLink } from "lucide-react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { Crud } from "@/components/admin/crud";
import { ImageInput } from "@/components/admin/image-input";
import { useAdmin } from "@/components/admin/shared";
import { SelectField, SwitchField, TextField } from "@/components/form-fields";
import { FruitImage } from "@/components/shop/fruit-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";

// {{campaign.name}} জায়গায় Facebook নিজেই ক্যাম্পেইনের নাম বসায়
const AD_PARAMS = "utm_source=facebook&utm_campaign={{campaign.name}}";

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Couldn't copy. Open the page and copy its address.");
  }
}

function Links({ landing }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => copy(`${window.location.origin}/l/${landing.slug}`, "Page link copied")}><Copy /> Page link</Button>
      <Button variant="outline" size="sm" onClick={() => copy(AD_PARAMS, "URL parameters copied")}><Copy /> URL parameters</Button>
      <a href={`/l/${landing.slug}`} target="_blank" aria-label={`Open ${landing.title}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })}><ExternalLink /></a>
    </div>
  );
}

export default function Landings() {
  const products = useAdmin("products");
  const options = Object.fromEntries((products.data ?? []).filter((p) => p.variants.some((v) => v.price)).map((p) => [p.id, `${p.name}${p.isActive ? "" : " (hidden)"}`]));
  return (
    <>
      <p className="max-w-prose text-muted-foreground">One page per ad, for one fruit, with the order form on it. In Facebook Ads Manager, paste the page link as the website URL and the URL parameters under Tracking. Then Ad results shows orders and profit for each campaign.</p>
      <Crud
        path="landings"
        noun="ad page"
        empty={{ title: "", slug: "", productId: "", subtitle: "", image: "", body: "", isActive: true }}
        nameOf={(l) => l.title}
        columns={[["Title", (l) => <span className="font-medium">{l.title}</span>], ["Fruit", (l) => options[l.productId]], ["For the ad", (l) => <Links landing={l} />]]}
        fields={(control) => (
          <>
            <SelectField control={control} name="productId" label="Fruit" options={options} placeholder="Choose a fruit" />
            <TextField control={control} name="title" label="Headline (Bangla)" placeholder="বাগান থেকে আসা মিষ্টি কমলা" required />
            <TextField control={control} name="slug" label="Link name (English)" placeholder="komola-december" pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and hyphens" required />
            <TextField control={control} name="subtitle" label="Short text under the headline" multiline rows={2} />
            <Controller
              control={control}
              name="image"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="image">Photo (optional, the fruit&apos;s own photo shows if empty)</FieldLabel>
                  {field.value && (
                    <div className="flex items-end gap-2">
                      <FruitImage src={field.value} alt="" className="w-40" />
                      <Button type="button" variant="outline" size="sm" onClick={() => field.onChange("")}>Remove photo</Button>
                    </div>
                  )}
                  <ImageInput id="image" onUploaded={([url]) => field.onChange(url)} />
                </Field>
              )}
            />
            <TextField control={control} name="body" label="Details (Markdown)" multiline rows={8} placeholder={"## কেন আমাদের কমলা\n\n- ..."} description="Leave empty to show the fruit's own description." />
            <SwitchField control={control} name="isActive" label="Page is live" />
          </>
        )}
      />
    </>
  );
}
