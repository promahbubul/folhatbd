"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { CartLines } from "@/components/shop/cart-lines";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { taka, ZONES } from "@/lib/format";
import { checkoutSchema } from "@/lib/schemas";
import { getAttribution, track } from "@/lib/tracking";
import { useCart, useCartLines } from "@/store/cart";

export function CheckoutForm({ settings }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hydrated, lines, count, subtotal, hasProblem } = useCartLines();
  const charges = { INSIDE_DHAKA: settings.deliveryInsideDhaka, OUTSIDE_DHAKA: settings.deliveryOutsideDhaka };
  const form = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { customerName: "", phone: "", address: "", zone: "INSIDE_DHAKA", note: "" },
  });
  const zone = useWatch({ control: form.control, name: "zone" });

  const started = useRef(false);
  useEffect(() => {
    if (!count || started.current) return;
    started.current = true;
    track("InitiateCheckout", { value: subtotal, currency: "BDT", num_items: count });
  }, [count, subtotal]);

  const order = useMutation({
    mutationFn: (values) =>
      api.post("/orders", { ...values, ...getAttribution(), items: lines.map(({ variantId, quantity }) => ({ variantId, quantity })) }),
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
              <RadioGroup value={field.value} onValueChange={field.onChange} className="sm:grid-cols-2">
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
        <TextField control={form.control} name="note" label="Order note (optional)" multiline rows={2} />
      </FieldGroup>
      <aside className="space-y-3 rounded border p-5 lg:sticky lg:top-36">
        <h2 className="text-lg font-semibold">Your order</h2>
        <CartLines lines={lines} />
        <dl className="space-y-1 border-t pt-3">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{taka(charges[zone])}</dd></div>
          <div className="flex justify-between pt-1 text-xl font-bold"><dt>Total</dt><dd>{taka(subtotal + charges[zone])}</dd></div>
        </dl>
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={order.isPending || hasProblem}>
          {order.isPending && <Spinner />} {hasProblem ? "Fix the stock issue first" : "Confirm order"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">Pay in cash when your fruit arrives.</p>
      </aside>
    </form>
  );
}
