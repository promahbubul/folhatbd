"use client";

import { useForm } from "react-hook-form";
import { Loadable, useAdmin, useSave } from "@/components/admin/shared";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { api } from "@/lib/api";

function SettingsForm({ settings }) {
  const { control, handleSubmit } = useForm({ defaultValues: settings });
  const save = useSave((v) => api.put("/admin/settings", v));
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} className="max-w-xl">
      <FieldGroup>
        <TextField control={control} name="shopName" label="Shop name" required />
        <TextField control={control} name="phone" label="Phone number" type="tel" placeholder="01XXXXXXXXX" description="Leave empty to hide the phone number." />
        <TextField control={control} name="whatsapp" label="WhatsApp number" type="tel" placeholder="01XXXXXXXXX" description="Leave empty to hide the WhatsApp button." />
        <div className="grid grid-cols-2 gap-4">
          <TextField control={control} name="deliveryInsideDhaka" label="Delivery inside Dhaka (৳)" type="number" min="0" required />
          <TextField control={control} name="deliveryOutsideDhaka" label="Delivery outside Dhaka (৳)" type="number" min="0" required />
        </div>
        <TextField control={control} name="notice" label="Notice at the top of the site" multiline rows={2} description="Leave empty to show delivery charges instead." />
        <Button type="submit" size="lg" disabled={save.isPending}>Save</Button>
      </FieldGroup>
    </form>
  );
}

export default function Settings() {
  const query = useAdmin("settings");
  return <Loadable query={query}>{(settings) => <SettingsForm settings={settings} />}</Loadable>;
}
