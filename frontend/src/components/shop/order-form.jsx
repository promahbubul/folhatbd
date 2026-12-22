"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { SelectField, TextField } from "@/components/form-fields";
import { CouponBox } from "@/components/shop/coupon-box";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { day, PAYMENT, slotList, taka, today, ZONES } from "@/lib/format";
import { priceOrder } from "@/lib/pricing";
import { checkoutSchema, phone as phoneSchema } from "@/lib/schemas";
import { getAttribution, track } from "@/lib/tracking";
import { cn } from "@/lib/utils";
import { useRecentOrders } from "@/store/recent-orders";

const ANY = "ANY";

const Step = ({ n, children }) => (
  <h2 className="flex items-center gap-3 border-b border-dashed pb-3 text-lg font-bold [&:not(:first-child)]:mt-4">
    <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary ring-1 ring-primary/30">{n}</span>{children}
  </h2>
);
const LEAD_DELAY = 2000;

// নম্বর ঠিকমতো লেখা হলে একটু থেমে কার্টসহ পাঠায়, যাতে অর্ডার শেষ না হলে কল করা যায়
function useLead(values, active) {
  const sent = useRef("");
  const number = phoneSchema.safeParse(values.phone);
  const body = active && number.success ? JSON.stringify({ ...values, phone: number.data }) : "";
  useEffect(() => {
    if (!body || body === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = body;
      api.post("/leads", { ...JSON.parse(body), ...getAttribution() }).catch(() => {}); // না গেলেও ক্রেতার কিছু আটকায় না
    }, LEAD_DELAY);
    return () => clearTimeout(timer);
  }, [body]);
}

// lines: [{ variantId, quantity, price }], summary: অর্ডারের ফলের তালিকা, landing: অ্যাড পেজের slug
export function OrderForm({ settings, areas, methods, lines, subtotal, hasProblem, summary, landing, onPlaced, className }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [coupon, setCoupon] = useState(null);
  const { control, handleSubmit, setValue } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { customerName: "", phone: "", address: "", zone: "INSIDE_DHAKA", areaId: ANY, deliveryDate: ANY, deliverySlot: ANY, note: "", paymentMethod: "COD" },
  });
  const [zone, areaId, phone, name, address, paymentMethod] = useWatch({ control, name: ["zone", "areaId", "phone", "customerName", "address", "paymentMethod"] });
  const charges = { INSIDE_DHAKA: settings.deliveryInsideDhaka, OUTSIDE_DHAKA: settings.deliveryOutsideDhaka };
  const zoneAreas = areas.filter((a) => a.zone === zone);
  const charge = zoneAreas.find((a) => String(a.id) === areaId)?.charge ?? charges[zone];
  const price = priceOrder({ settings, zone, charge, subtotal, coupon });
  const chargeOf = (value, amount) => (priceOrder({ settings, zone: value, charge: amount, subtotal }).isFree ? "Free" : taka(amount));
  const inDhaka = zone === "INSIDE_DHAKA"; // ঢাকার বাইরে কুরিয়ারে যায়, দিন-সময় বেছে নেওয়া যায় না
  const slots = slotList(settings);
  const payments = ["COD", ...new Set(methods.map((m) => m.type))];
  const dates = Array.from({ length: 6 }, (_, i) => today(i + 1));
  const items = lines.map(({ variantId, quantity }) => ({ variantId, quantity }));

  const order = useMutation({
    mutationFn: ({ areaId, deliveryDate, deliverySlot, ...values }) =>
      api.post("/orders", {
        ...values,
        areaId: areaId === ANY ? null : areaId,
        deliveryDate: inDhaka && deliveryDate !== ANY ? deliveryDate : null,
        deliverySlot: inDhaka && deliverySlot !== ANY ? deliverySlot : null,
        coupon: price.coupon?.code,
        ...getAttribution(),
        landing,
        items,
      }),
    onSuccess: ({ code, total }, values) => {
      track("Purchase", { value: total, currency: "BDT", content_type: "product", content_ids: items.map((l) => String(l.variantId)) }, code);
      useRecentOrders.getState().remember({ code, phone: values.phone, total, at: new Date().toISOString() });
      router.replace(`/order/${code}`);
      onPlaced?.();
    },
    onError: (err) => {
      toast.error(err.message);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      router.refresh(); // দাম, স্টক বা চার্জ বদলে থাকলে নতুনটা দেখায়
    },
  });
  const busy = order.isPending || order.isSuccess;
  useLead({ phone, name, address, landing, items }, !busy && items.length > 0);

  return (
    <form onSubmit={handleSubmit((v) => !busy && order.mutate(v))} noValidate className={cn("grid items-start gap-8 lg:grid-cols-[1fr_24rem]", className)}>
      <FieldGroup className="gap-6 rounded-xl border bg-card p-5 shadow-card sm:p-7">
        <Step n={1}>Your details</Step>
        <TextField control={control} name="customerName" label="Your name" autoComplete="name" className="h-11" />
        <TextField control={control} name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" description="We will call this number to confirm. If you don't finish the order, we may call once to help." className="h-11" />
        <TextField control={control} name="address" label="Full address" multiline rows={3} autoComplete="street-address" placeholder="House, road, area, district" />
        <Step n={2}>Delivery</Step>
        <Controller
          control={control}
          name="zone"
          render={({ field }) => (
            <FieldSet>
              <FieldLegend variant="label">Delivery area</FieldLegend>
              <RadioGroup value={field.value} onValueChange={(v) => { field.onChange(v); setValue("areaId", ANY); }} className="sm:grid-cols-2">
                {Object.entries(ZONES).map(([value, label]) => (
                  <FieldLabel key={value} htmlFor={value} className="flex w-full cursor-pointer items-center gap-3 rounded-lg border bg-card p-3.5">
                    <RadioGroupItem id={value} value={value} />
                    {label}
                    <span className="ml-auto font-semibold">{chargeOf(value, charges[value])}</span>
                  </FieldLabel>
                ))}
              </RadioGroup>
            </FieldSet>
          )}
        />
        {zoneAreas.length > 0 && (
          <SelectField className="data-[size=default]:h-11" control={control} name="areaId" label="Your area" options={{ [ANY]: `Not listed (${chargeOf(zone, charges[zone])})`, ...Object.fromEntries(zoneAreas.map((a) => [a.id, `${a.name} (${chargeOf(zone, a.charge)})`])) }} />
        )}
        {inDhaka && (
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField className="data-[size=default]:h-11" control={control} name="deliveryDate" label="Delivery day" options={{ [ANY]: "As soon as possible", ...Object.fromEntries(dates.map((d) => [d, day(d)])) }} />
            {slots.length > 0 && <SelectField className="data-[size=default]:h-11" control={control} name="deliverySlot" label="Delivery time" options={{ [ANY]: "Any time", ...Object.fromEntries(slots.map((s) => [s, s])) }} />}
          </div>
        )}
        <TextField control={control} name="note" label="Order note (optional)" multiline rows={2} />
        {payments.length > 1 && <Step n={3}>Payment</Step>}
        {payments.length > 1 && (
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <FieldSet>
                <FieldLegend variant="label">How do you want to pay?</FieldLegend>
                <RadioGroup value={field.value} onValueChange={field.onChange} className="grid-cols-2">
                  {payments.map((type) => (
                    <FieldLabel key={type} htmlFor={type} className="flex w-full cursor-pointer items-center gap-3 rounded-lg border bg-card p-3.5 first:col-span-2">
                      <RadioGroupItem id={type} value={type} />
                      {PAYMENT[type]}
                    </FieldLabel>
                  ))}
                </RadioGroup>
              </FieldSet>
            )}
          />
        )}
      </FieldGroup>
      <aside className="space-y-3 rounded-xl border bg-card p-5 shadow-card lg:sticky lg:top-36">
        <h2 className="text-lg font-semibold">Your order</h2>
        {summary}
        <CouponBox coupon={coupon} short={price.toCoupon} phone={phoneSchema.safeParse(phone).data} onChange={setCoupon} />
        <dl className="space-y-1 border-t pt-3">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(subtotal)}</dd></div>
          {price.discount > 0 && <div className="flex justify-between text-brand"><dt>Coupon discount</dt><dd>{taka(-price.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{price.delivery ? taka(price.delivery) : "Free"}</dd></div>
          <div className="mt-2 flex justify-between border-t pt-3 text-xl font-bold"><dt>Total</dt><dd className="text-primary">{taka(price.total)}</dd></div>
        </dl>
        {price.toFree > 0 && price.delivery > 0 && <p className="text-sm text-muted-foreground">Add {taka(price.toFree)} more for free delivery.</p>}
        <Button type="submit" size="lg" className="h-12 w-full text-base shadow-lift" disabled={busy || hasProblem}>
          {busy && <Spinner />} {hasProblem ? "Fix the stock issue first" : "Confirm order"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">{paymentMethod === "COD" ? "Pay in cash when your fruit arrives." : `Confirm first. The next page shows our ${paymentMethod === "BANK" ? "bank account" : `${PAYMENT[paymentMethod]} number`}.`}</p>
      </aside>
    </form>
  );
}
