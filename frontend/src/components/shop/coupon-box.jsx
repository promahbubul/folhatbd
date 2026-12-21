"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { taka } from "@/lib/format";

const benefit = ({ type, value, maxDiscount }) => {
  if (type === "FREE_DELIVERY") return "free delivery";
  if (type === "FIXED") return `${taka(value)} off`;
  return `${value}% off${maxDiscount ? `, up to ${taka(maxDiscount)}` : ""}`;
};

export function CouponBox({ coupon, short, phone, onChange }) {
  const [code, setCode] = useState("");
  const check = useMutation({
    mutationFn: () => api.post("/coupons/check", { code, phone }),
    onSuccess: (data) => {
      onChange(data);
      setCode("");
    },
  });
  const apply = () => code.trim() && !check.isPending && check.mutate();

  if (coupon)
    return (
      <div className="space-y-1 border-t pt-3">
        <div className="flex items-center justify-between gap-3">
          <p><span className="font-semibold">{coupon.code}</span>: {benefit(coupon)}</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>Remove</Button>
        </div>
        {short > 0 && <p className="text-sm text-destructive">Add {taka(short)} more to use this coupon.</p>}
      </div>
    );
  return (
    <div className="space-y-1.5 border-t pt-3">
      <div className="flex gap-2">
        {/* Enter চাপলে পুরো অর্ডার চলে যাওয়া ঠেকাতে */}
        <Input value={code} onChange={(e) => { setCode(e.target.value); check.reset(); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} placeholder="Coupon code" aria-label="Coupon code" aria-invalid={check.isError} autoCapitalize="characters" autoComplete="off" className="h-10 uppercase placeholder:normal-case" />
        <Button type="button" variant="outline" className="h-10 px-4" disabled={!code.trim() || check.isPending} onClick={apply}>{check.isPending && <Spinner />} Apply</Button>
      </div>
      {check.isError && <p role="alert" className="text-sm text-destructive">{check.error.message}</p>}
    </div>
  );
}
