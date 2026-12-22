"use client";

import { useState } from "react";
import { useSave } from "@/components/admin/shared";
import { OptionSelect } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { PAYMENT, PAYMENT_STATUS, taka } from "@/lib/format";

function ReceivedForm({ order: o, save, onCancel }) {
  const [amount, setAmount] = useState(o.total);
  const [method, setMethod] = useState(o.paymentMethod);
  const [trxId, setTrxId] = useState(o.trxId ?? "");
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ action: "CONFIRM", amount, method, trxId }); }}>
      <div className="flex gap-2">
        <Input type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount received" className="w-28" />
        <OptionSelect options={{ ...PAYMENT, COD: "Cash" }} value={method} onChange={setMethod} aria-label="Paid by" className="flex-1" />
      </div>
      <Input value={trxId} onChange={(e) => setTrxId(e.target.value)} placeholder="Transaction ID" aria-label="Transaction ID" className="uppercase placeholder:normal-case" />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={save.isPending}>Save payment</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export function PaymentReview({ order: o }) {
  const [open, setOpen] = useState(false);
  const save = useSave((data) => api.patch(`/admin/orders/${o.id}/payment`, data), { onSuccess: () => setOpen(false) });
  const { paymentStatus: status } = o;
  const act = (action, question) => window.confirm(question) && save.mutate({ action });
  return (
    <section aria-label="Payment" className="space-y-2 rounded border p-3 text-sm">
      <p className="flex justify-between gap-3"><span className="font-semibold">{PAYMENT[o.paymentMethod]}</span><span className={status === "PENDING" ? "font-semibold text-destructive" : ""}>{o.paymentMethod === "COD" && status === "UNPAID" ? "Pays on delivery" : PAYMENT_STATUS[status]}</span></p>
      {o.trxId && <p className="break-all">Transaction ID: <strong className="select-all">{o.trxId}</strong></p>}
      {o.trxId && o.paidTo && <p className="break-all">Sent to {o.paidTo}{o.paidFrom && ` from ${o.paidFrom}`}</p>}
      {status === "PAID" && <p>Received {taka(o.paidAmount)}{o.status !== "CANCELLED" && (o.total > o.paidAmount ? `, ${taka(o.total - o.paidAmount)} left to collect` : o.total < o.paidAmount ? `, ${taka(o.paidAmount - o.total)} too much` : "")}</p>}
      {status === "PAID" && o.status === "CANCELLED" && <p className="text-destructive">Order cancelled. Send the money back, then mark it refunded.</p>}
      {open ? (
        <ReceivedForm order={o} save={save} onCancel={() => setOpen(false)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== "PAID" && <Button size="sm" variant={status === "PENDING" ? "default" : "outline"} disabled={save.isPending} onClick={() => setOpen(true)}>{status === "PENDING" ? "Money received" : "Add a payment"}</Button>}
          {status === "PENDING" && <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => act("REJECT", `No payment found for ${o.code}? The customer will be asked to send the transaction ID again.`)}>Not found</Button>}
          {status === "PAID" && <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => act("REFUND", `Did you send ${taka(o.paidAmount)} back for ${o.code}?`)}>Mark refunded</Button>}
          {status === "PAID" && <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => act("REJECT", `Undo the payment on ${o.code}? The customer will see that it was not found.`)}>Undo</Button>}
        </div>
      )}
    </section>
  );
}
