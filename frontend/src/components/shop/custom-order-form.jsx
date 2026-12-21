"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { customOrderSchema } from "@/lib/schemas";
import { track } from "@/lib/tracking";

export function CustomOrderForm({ fruit }) {
  const router = useRouter();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(customOrderSchema),
    defaultValues: { customerName: "", phone: "", address: "", details: fruit ? `${fruit}: ` : "" },
  });
  const send = useMutation({
    mutationFn: (values) => api.post("/custom-orders", values),
    onSuccess: ({ code }) => {
      track("Lead", { content_name: "custom-order" }, code);
      router.replace(`/order/${code}`);
    },
    onError: (err) => toast.error(err.message),
  });
  return (
    <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
      <FieldGroup>
        <TextField control={control} name="details" label="Which fruits, and how much?" multiline rows={5} placeholder={"যেমন:\nফুজি আপেল ১০ কেজি\nমাল্টা ১ কার্টন"} />
        <TextField control={control} name="customerName" label="Your name" autoComplete="name" className="h-11" />
        <TextField control={control} name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="h-11" />
        <TextField control={control} name="address" label="Address (optional)" multiline rows={2} />
        <Button type="submit" size="lg" className="h-12 text-base" disabled={send.isPending || send.isSuccess}>{send.isPending && <Spinner />} Send list</Button>
      </FieldGroup>
    </form>
  );
}
