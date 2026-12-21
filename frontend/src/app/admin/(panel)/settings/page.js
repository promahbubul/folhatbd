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
        <div className="grid grid-cols-2 gap-4">
          <TextField control={control} name="freeInsideDhaka" label="Free inside Dhaka from (৳)" type="number" min="0" placeholder="Never free" description="Fruit total, before coupons." />
          <TextField control={control} name="freeOutsideDhaka" label="Free outside Dhaka from (৳)" type="number" min="0" placeholder="Never free" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <TextField control={control} name="timeInsideDhaka" label="Delivery time inside Dhaka" placeholder="24-48 hours" />
          <TextField control={control} name="timeOutsideDhaka" label="Delivery time outside Dhaka" placeholder="2-3 days" />
        </div>
        <TextField control={control} name="deliverySlots" label="Delivery times customers can choose" multiline rows={3} description="One time per line. Leave empty to hide this choice at checkout." />
        <TextField control={control} name="address" label="Address" multiline rows={2} description="Leave empty to hide it." />
        <TextField control={control} name="facebookUrl" label="Facebook page" type="url" placeholder="https://facebook.com/yourpage" description="Leave empty to hide it." />
        <TextField control={control} name="notice" label="Notice at the top of the site" multiline rows={2} description="Leave empty to show delivery charges instead." />
        <Button type="submit" size="lg" disabled={save.isPending}>Save</Button>
      </FieldGroup>
    </form>
  );
}

function BlockedNumbers() {
  const query = useAdmin("blocked");
  const unblock = useSave((phone) => api.delete(`/admin/blocked/${phone}`), { message: "Number unblocked" });
  return (
    <section className="max-w-xl border-t pt-5">
      <h2 className="mb-2 font-semibold">Blocked numbers</h2>
      {query.data?.length ? (
        <ul className="divide-y">
          {query.data.map((b) => <li key={b.phone} className="flex items-center justify-between py-2">{b.phone}<Button variant="outline" onClick={() => unblock.mutate(b.phone)}>Unblock</Button></li>)}
        </ul>
      ) : (
        <p className="text-muted-foreground">None. You can block a number from its order.</p>
      )}
    </section>
  );
}

export default function Settings() {
  const query = useAdmin("settings");
  return (
    <Loadable query={query}>
      {(settings) => (
        <>
          <SettingsForm settings={settings} />
          <BlockedNumbers />
        </>
      )}
    </Loadable>
  );
}
