"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { SelectField, TextField } from "@/components/form-fields";
import { CartLines } from "@/components/shop/cart-lines";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { day, slotList, taka, today, ZONES } from "@/lib/format";
import { checkoutSchema } from "@/lib/schemas";
import { getAttribution, track } from "@/lib/tracking";
import { useCart, useCartLines } from "@/store/cart";

const ANY = "ANY";

export function CheckoutForm({ settings, areas }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hydrated, lines, count, subtotal, hasProblem } = useCartLines();
  const charges = { INSIDE_DHAKA: settings.deliveryInsideDhaka, OUTSIDE_DHAKA: settings.deliveryOutsideDhaka };
  const form = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { customerName: "", phone: "", address: "", zone: "INSIDE_DHAKA", areaId: ANY, deliveryDate: ANY, deliverySlot: ANY, note: "" },
  });
  const [zone, areaId] = useWatch({ control: form.control, name: ["zone", "areaId"] });
  const zoneAreas = areas.filter((a) => a.zone === zone);
  const charge = zoneAreas.find((a) => String(a.id) === areaId)?.charge ?? charges[zone];
  const inDhaka = zone === "INSIDE_DHAKA"; // ঢাকার বাইরে কুরিয়ারে যায়, দিন-সময় বেছে নেওয়া যায় না
  const slots = slotList(settings);
  const dates = Array.from({ length: 6 }, (_, i) => today(i + 1));

  const started = useRef(false);
  useEffect(() => {
    if (!count || started.current) return;
    started.current = true;
    track("InitiateCheckout", { value: subtotal, currency: "BDT", num_items: count });
  }, [count, subtotal]);

  const order = useMutation({
    mutationFn: ({ areaId, deliveryDate, deliverySlot, ...values }) =>
      api.post("/orders", {
        ...values,
        areaId: areaId === ANY ? null : areaId,
        deliveryDate: inDhaka && deliveryDate !== ANY ? deliveryDate : null,
        deliverySlot: inDhaka && deliverySlot !== ANY ? deliverySlot : null,
        ...getAttribution(), items: lines.map(({ variantId, quantity }) => ({ variantId, quantity })),
      }),
    onSuccess: ({ code, total }) => {
      track("Purchase", { value: total, currency: "BDT", content_type: "product", content_ids: lines.map((l) => String(l.variantId)) }, code);
      router.replace(`/order/${code}`);
      useCart.getState().clear();
    },
    onError: (err) => {
      toast.error(err.message);
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  if (!hydrated || order.isSuccess) return <Skeleton className="h-96 w-full" />;
  if (!count)
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Your cart is empty. Add some fruit first.</p>
        <Link href="/products" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>Browse fruits</Link>
      </div>
    );

  return (
    <form onSubmit={form.handleSubmit((v) => order.mutate(v))} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
      <FieldGroup>
        <TextField control={form.control} name="customerName" label="Your name" autoComplete="name" className="h-11" />
        <TextField control={form.control} name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" description="We will call this number to confirm." className="h-11" />
        <TextField control={form.control} name="address" label="Full address" multiline rows={3} autoComplete="street-address" placeholder="House, road, area, district" />
        <Controller
          control={form.control}
          name="zone"
          render={({ field }) => (
            <FieldSet>
              <FieldLegend variant="label">Delivery area</FieldLegend>
              <RadioGroup value={field.value} onValueChange={(v) => { field.onChange(v); form.setValue("areaId", ANY); }} className="sm:grid-cols-2">
                {Object.entries(ZONES).map(([value, label]) => (
                  <FieldLabel key={value} htmlFor={value} className="flex w-full cursor-pointer items-center gap-3 rounded border bg-card p-3">
                    <RadioGroupItem id={value} value={value} />
                    {label}
                    <span className="ml-auto font-semibold">{taka(charges[value])}</span>
                  </FieldLabel>
                ))}
              </RadioGroup>
            </FieldSet>
          )}
        />
        {zoneAreas.length > 0 && (
          <SelectField className="data-[size=default]:h-11" control={form.control} name="areaId" label="Your area" options={{ [ANY]: `Not listed (${taka(charges[zone])})`, ...Object.fromEntries(zoneAreas.map((a) => [a.id, `${a.name} (${taka(a.charge)})`])) }} />
        )}
        {inDhaka && (
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField className="data-[size=default]:h-11" control={form.control} name="deliveryDate" label="Delivery day" options={{ [ANY]: "As soon as possible", ...Object.fromEntries(dates.map((d) => [d, day(d)])) }} />
            {slots.length > 0 && <SelectField className="data-[size=default]:h-11" control={form.control} name="deliverySlot" label="Delivery time" options={{ [ANY]: "Any time", ...Object.fromEntries(slots.map((s) => [s, s])) }} />}
          </div>
        )}
        <TextField control={form.control} name="note" label="Order note (optional)" multiline rows={2} />
      </FieldGroup>
      <aside className="space-y-3 rounded border p-5 lg:sticky lg:top-36">
        <h2 className="text-lg font-semibold">Your order</h2>
        <CartLines lines={lines} />
        <dl className="space-y-1 border-t pt-3">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{taka(charge)}</dd></div>
          <div className="flex justify-between pt-1 text-xl font-bold"><dt>Total</dt><dd>{taka(subtotal + charge)}</dd></div>
        </dl>
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={order.isPending || hasProblem}>
          {order.isPending && <Spinner />} {hasProblem ? "Fix the stock issue first" : "Confirm order"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">Pay in cash when your fruit arrives.</p>
      </aside>
    </form>
  );
}
