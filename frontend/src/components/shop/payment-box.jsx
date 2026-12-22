"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { dueOf, PAYMENT, taka } from "@/lib/format";
import { paymentSchema } from "@/lib/schemas";
import { useHydrated } from "@/store/cart";
import { useRecentOrders } from "@/store/recent-orders";

const ACTION = { PERSONAL: "Send Money", AGENT: "Cash Out", MERCHANT: "Payment" };

function CopyLine({ label, value, copy = value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1 text-right font-semibold">
        <span className="break-all">{value}</span>
        <Button type="button" variant="ghost" size="icon" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => navigator.clipboard.writeText(String(copy)).then(() => toast.success("Copied"), () => toast.error("Couldn't copy. Please write it down."))}><Copy /></Button>
      </dd>
    </div>
  );
}
const Line = ({ label, value }) => value ? <div className="flex justify-between gap-3 py-1.5 pr-9"><dt className="text-muted-foreground">{label}</dt><dd className="text-right">{value}</dd></div> : null;

function PayForm({ order: o, methods, onDone }) {
  const [chosen, setChosen] = useState(null);
  // চেকআউটে যেটা বেছেছিলেন সেটাই আগে খোলা থাকে
  const method = methods.find((m) => m.id === chosen) ?? methods.find((m) => m.type === o.paymentMethod) ?? methods[0];
  const bank = method.type === "BANK";
  const { control, handleSubmit } = useForm({ resolver: zodResolver(paymentSchema), defaultValues: { trxId: "", paidFrom: "" } });
  const send = useMutation({
    mutationFn: (values) => api.post("/payments", { ...values, code: o.code, phone: o.phone, methodId: method.id }),
    onSuccess: () => toast.success("Thank you. We will check your payment."),
    onError: (err) => toast.error(err.message),
    onSettled: onDone,
  });
  return (
    <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
      <FieldGroup className="gap-4">
        {methods.length > 1 && (
          <FieldSet>
            <FieldLegend variant="label">Pay with</FieldLegend>
            <RadioGroup value={String(method.id)} onValueChange={(v) => setChosen(Number(v))} className="grid-cols-2 gap-2">
              {methods.map((m) => (
                <FieldLabel key={m.id} htmlFor={`pay-${m.id}`} className="flex w-full cursor-pointer items-center gap-2 rounded-lg border bg-card p-3.5">
                  <RadioGroupItem id={`pay-${m.id}`} value={String(m.id)} />
                  {m.bankName ?? PAYMENT[m.type]}
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>
        )}
        <div>
          <p>{bank ? "Send this amount to our bank account:" : <>Open {PAYMENT[method.type]}, choose <strong>{ACTION[method.accountType]}</strong> and send this amount:</>}</p>
          <dl className="mt-2 divide-y border-y">
            <CopyLine label="Amount" value={taka(o.total)} copy={o.total} />
            <CopyLine label={bank ? "Account number" : `${PAYMENT[method.type]} number`} value={method.number} />
            <Line label="Account name" value={method.accountName} />
            <Line label="Bank" value={method.bankName} />
            <Line label="Branch" value={method.branch} />
            {method.routing && <CopyLine label="Routing number" value={method.routing} />}
            <CopyLine label="Reference" value={o.code} />
          </dl>
          {method.instructions && <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{method.instructions}</p>}
        </div>
        <TextField control={control} name="trxId" label={bank ? "Transaction or slip number" : "Transaction ID (TrxID)"} description={bank ? "It is on your bank receipt." : "It is in the message you get after sending."} autoCapitalize="characters" autoComplete="off" className="h-11 uppercase" />
        <TextField control={control} name="paidFrom" label={bank ? "Your bank and account name" : `${PAYMENT[method.type]} number you sent from`} inputMode={bank ? "text" : "tel"} autoComplete="off" className="h-11" />
        <Button type="submit" size="lg" className="h-12 text-base" disabled={send.isPending}>{send.isPending && <Spinner />} I have paid</Button>
      </FieldGroup>
    </form>
  );
}

// order: /track-এর উত্তর ও ফোন নম্বর
export function PaymentBox({ order: o, onDone }) {
  const [open, setOpen] = useState(false);
  const payable = ["UNPAID", "REJECTED", "REFUNDED"].includes(o.paymentStatus) && !["DELIVERED", "CANCELLED"].includes(o.status);
  const methods = useQuery({ queryKey: ["payment-methods"], queryFn: () => api.get("/payment-methods"), enabled: payable });
  const due = dueOf(o);

  if (o.paymentStatus === "PAID")
    return <p>We received <strong>{taka(o.paidAmount)}</strong> by {PAYMENT[o.paymentMethod]}. {o.status === "CANCELLED" ? "Contact us about your refund." : due > 0 && o.status !== "DELIVERED" ? `Pay the other ${taka(due)} when your fruit arrives.` : "Thank you."}</p>;
  if (o.paymentStatus === "PENDING")
    return <p>We got your transaction ID <strong className="break-all">{o.trxId}</strong> and are checking the payment.</p>;
  if (!payable) return o.paymentStatus === "REFUNDED" ? <p>Your payment was refunded.</p> : null;
  if (methods.isPending) return <Skeleton className="h-24 w-full" />;
  if (!methods.data?.length) return <p>Pay {taka(o.total)} in cash when your fruit arrives.</p>;

  const cash = o.paymentMethod === "COD";
  return (
    <div className="space-y-4">
      {o.paymentStatus === "REJECTED" && <p role="alert" className="text-destructive">We couldn&apos;t find your payment. Check the transaction ID and send it again, or contact us.</p>}
      {o.paymentStatus === "REFUNDED" && <p>Your last payment was refunded.</p>}
      {cash && <p>Pay {taka(o.total)} in cash when your fruit arrives.</p>}
      {cash && !open ? (
        <Button variant="outline" size="lg" className="h-11 w-full" onClick={() => setOpen(true)}>Pay online now instead</Button>
      ) : (
        <PayForm order={o} methods={methods.data} onDone={onDone} />
      )}
    </div>
  );
}

// অর্ডার দেওয়ার পরের পাতায়। ফোন নম্বর এই ব্রাউজারে জমা অর্ডার থেকে আসে।
export function OrderPayment({ code }) {
  const hydrated = useHydrated();
  const phone = useRecentOrders((s) => s.orders.find((o) => o.code === code)?.phone);
  const order = useQuery({ queryKey: ["order", code, phone], queryFn: async () => ({ ...(await api.post("/track", { code, phone })), phone }), enabled: hydrated && !!phone });
  const o = order.data;
  if (!hydrated || (phone && order.isPending)) return <Skeleton className="h-24 w-full" />;
  if (!o) return <Link href={`/track?code=${code}`} className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 w-full" })}>See how to pay</Link>;
  return (
    <section className="rounded-xl border bg-card p-5 text-left shadow-card" aria-live="polite">
      <h2 className="mb-3 text-lg font-semibold">{o.paymentMethod === "COD" ? "Payment" : `Pay by ${PAYMENT[o.paymentMethod]}`}</h2>
      <PaymentBox order={o} onDone={() => order.refetch()} />
    </section>
  );
}
