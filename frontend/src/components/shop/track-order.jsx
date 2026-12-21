"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { num, CUSTOM_STATUS, dateTime, day, ORDER_STATUS, taka } from "@/lib/format";
import { trackSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";

function Steps({ labels, status }) {
  if (status === "CANCELLED") return <p className="font-semibold text-destructive">This order was cancelled</p>;
  const steps = Object.entries(labels).filter(([key]) => key !== "CANCELLED");
  const current = steps.findIndex(([key]) => key === status);
  return (
    <ol className="grid grid-cols-4 gap-2 text-center text-sm">
      {steps.map(([key, label], i) => (
        <li key={key} aria-current={i === current ? "step" : undefined} className="space-y-1.5">
          <span className={cn("mx-auto flex size-8 items-center justify-center rounded-full border", i <= current ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
            {i <= current ? <Check className="size-4" /> : num(i + 1)}
          </span>
          <span className={i === current ? "font-semibold" : "text-muted-foreground"}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

export function TrackOrder({ code }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(trackSchema), defaultValues: { code, phone: "" } });
  const find = useMutation({ mutationFn: (values) => api.post("/track", values) });
  const o = find.data;
  return (
    <>
      <form onSubmit={handleSubmit((v) => find.mutate(v))} noValidate>
        <FieldGroup>
          <TextField control={control} name="code" label="Order code" placeholder="FHXXXXXXX" autoCapitalize="characters" className="h-11 uppercase placeholder:normal-case" />
          <TextField control={control} name="phone" label="Mobile number used for the order" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" className="h-11" />
          <Button type="submit" size="lg" className="h-12 text-base" disabled={find.isPending}>{find.isPending && <Spinner />} Find order</Button>
        </FieldGroup>
      </form>
      {find.isError && <p role="alert" className="text-destructive">{find.error.message}</p>}
      {o && (
        <section className="space-y-5 rounded border bg-card p-5" aria-live="polite">
          <div>
            <h2 className="text-xl font-bold">{o.code}</h2>
            <p className="text-sm text-muted-foreground">{dateTime(o.createdAt)}</p>
          </div>
          {o.deliveryDate && <p>Delivery on <strong>{day(o.deliveryDate)}</strong>{o.deliverySlot && `, ${o.deliverySlot}`}</p>}
          <Steps labels={o.type === "order" ? ORDER_STATUS : CUSTOM_STATUS} status={o.status} />
          {o.type === "order" ? (
            <dl className="space-y-1.5 border-t pt-4">
              {o.items.map((i) => (
                <div key={i.id} className="flex justify-between gap-3"><dt>{i.productName}, {i.label} × {num(i.quantity)}</dt><dd>{taka(i.price * i.quantity)}</dd></div>
              ))}
              <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{taka(o.deliveryCharge)}</dd></div>
              <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
            </dl>
          ) : (
            <div className="space-y-2 border-t pt-4">
              <p className="whitespace-pre-line">{o.details}</p>
              {o.quotedPrice != null && <p className="text-lg font-bold">Price: {taka(o.quotedPrice)}</p>}
            </div>
          )}
        </section>
      )}
    </>
  );
}
