"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Check, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { PaymentBox } from "@/components/shop/payment-box";
import { ReviewForm } from "@/components/shop/review-form";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { num, CUSTOM_STATUS, dateTime, day, ORDER_STATUS, shortDate, taka } from "@/lib/format";
import { trackSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { toCartItem, useCart, useHydrated } from "@/store/cart";
import { useRecentOrders } from "@/store/recent-orders";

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

// আজকের দাম ও স্টকে কার্টে তোলে। যা এখন নেই তা বাদ দিয়ে জানিয়ে দেয়।
function OrderAgain({ items }) {
  const again = useMutation({
    mutationFn: () => api.get("/products"),
    onSuccess: (products) => {
      const { add, setOpen } = useCart.getState();
      const missing = [];
      for (const i of items) {
        const product = products.find((p) => p.id === i.productId);
        const variant = product?.variants.find((v) => v.id === i.variantId);
        const quantity = Math.min(i.quantity, variant?.stock ?? 0);
        if (quantity) add(toCartItem(product, variant), quantity);
        if (quantity < i.quantity) missing.push(quantity ? `${i.productName} (only ${num(quantity)} left)` : i.productName);
      }
      if (missing.length) toast.warning(`Not in stock now: ${missing.join(", ")}`);
      if (missing.length < items.length || items.length > 1) setOpen(true);
    },
    onError: (err) => toast.error(err.message),
  });
  return (
    <div className="space-y-1.5">
      <Button size="lg" className="h-11 w-full text-base" disabled={again.isPending} onClick={() => again.mutate()}>{again.isPending ? <Spinner /> : <RotateCcw />} Order this again</Button>
      <p className="text-center text-sm text-muted-foreground">Today&apos;s prices will apply.</p>
    </div>
  );
}

function OrderDetails({ order: o, onChange }) {
  const toReview = o.status === "DELIVERED" ? o.items.filter((i, n) => i.productId && !o.reviewed.includes(i.productId) && o.items.findIndex((x) => x.productId === i.productId) === n) : [];
  return (
    <>
      <dl className="space-y-1.5 border-t pt-4">
        {o.items.map((i) => (
          <div key={i.id} className="flex justify-between gap-3"><dt>{i.productName}, {i.label} × {num(i.quantity)}</dt><dd>{taka(i.price * i.quantity)}</dd></div>
        ))}
        {o.discount > 0 && <div className="flex justify-between text-muted-foreground"><dt>Coupon {o.couponCode}</dt><dd>{taka(-o.discount)}</dd></div>}
        <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{o.deliveryCharge ? taka(o.deliveryCharge) : "Free"}</dd></div>
        <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
      </dl>
      <div className="border-t pt-4 empty:hidden"><PaymentBox order={o} onDone={onChange} /></div>
      <OrderAgain items={o.items} />
      {toReview.map((i) => <ReviewForm key={i.productId} order={o} item={i} onDone={onChange} />)}
    </>
  );
}

function RecentOrders({ onChoose }) {
  const hydrated = useHydrated();
  const { orders, clear } = useRecentOrders();
  if (!hydrated || !orders.length) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Ordered from this browser</h2>
        <Button variant="ghost" size="sm" onClick={clear}>Clear list</Button>
      </div>
      <ul className="divide-y border-y">
        {orders.map((o) => (
          <li key={o.code}>
            <button type="button" onClick={() => onChoose(o)} className="flex w-full items-center gap-3 py-3 text-left hover:text-primary">
              <span className="font-semibold">{o.code}</span>
              <span className="text-sm text-muted-foreground">{shortDate(o.at)}</span>
              <span className="ml-auto">{taka(o.total)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TrackOrder({ code }) {
  const { control, handleSubmit, reset } = useForm({ resolver: zodResolver(trackSchema), defaultValues: { code, phone: "" } });
  const find = useMutation({ mutationFn: async (values) => ({ ...(await api.post("/track", values)), phone: values.phone }) });
  const o = find.data;
  const choose = ({ code, phone }) => {
    reset({ code, phone });
    find.mutate({ code, phone });
  };
  return (
    <>
      <RecentOrders onChoose={choose} />
      <form onSubmit={handleSubmit((v) => find.mutate(v))} noValidate>
        <FieldGroup>
          <TextField control={control} name="code" label="Order code" placeholder="FHXXXXXXX" autoCapitalize="characters" className="h-11 uppercase placeholder:normal-case" />
          <TextField control={control} name="phone" label="Mobile number used for the order" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" className="h-11" />
          <Button type="submit" size="lg" className="h-12 text-base sm:w-48" disabled={find.isPending}>{find.isPending && <Spinner />} Find order</Button>
        </FieldGroup>
      </form>
      {find.isError && <p role="alert" className="text-destructive">{find.error.message}</p>}
      {o && (
        <section className="space-y-5 rounded-xl border bg-card p-5 shadow-card sm:p-6" aria-live="polite">
          <div>
            <h2 className="text-xl font-bold">{o.code}</h2>
            <p className="text-sm text-muted-foreground">{dateTime(o.createdAt)}</p>
          </div>
          {o.deliveryDate && <p>Delivery on <strong>{day(o.deliveryDate)}</strong>{o.deliverySlot && `, ${o.deliverySlot}`}</p>}
          <Steps labels={o.type === "order" ? ORDER_STATUS : CUSTOM_STATUS} status={o.status} />
          {o.type === "order" ? (
            <OrderDetails order={o} onChange={() => find.mutate({ code: o.code, phone: o.phone })} />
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
