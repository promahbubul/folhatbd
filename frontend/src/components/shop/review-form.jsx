"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { reviewSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const LABELS = ["Very bad", "Bad", "Okay", "Good", "Very good"];

export function ReviewForm({ order, item, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, name: "", body: "" } });
  const send = useMutation({
    mutationFn: (values) => api.post("/reviews", { ...values, code: order.code, phone: order.phone, productId: item.productId }),
    onSuccess: () => {
      toast.success("Thank you. We will check your review and then show it.");
      onDone();
    },
    onError: (err) => toast.error(err.message),
  });
  const id = `review-${item.productId}`;
  return (
    <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate className="border-t pt-4">
      <FieldGroup className="gap-4">
        <Controller
          control={control}
          name="rating"
          render={({ field, fieldState }) => (
            <FieldSet>
              <FieldLegend variant="label">How was the {item.productName}?</FieldLegend>
              <div className="flex">
                {LABELS.map((label, i) => (
                  <label key={label} title={label} className="cursor-pointer rounded p-1 has-focus-visible:ring-2 has-focus-visible:ring-ring">
                    <input type="radio" name={id} value={i + 1} checked={field.value === i + 1} onChange={() => field.onChange(i + 1)} className="sr-only" />
                    <span className="sr-only">{i + 1} stars, {label}</span>
                    <Star className={cn("size-8", i < field.value ? "fill-amber-500 text-amber-500" : "text-input")} />
                  </label>
                ))}
              </div>
              <FieldError errors={[fieldState.error]} />
            </FieldSet>
          )}
        />
        <TextField control={control} name="body" id={`${id}-body`} label="Your review (optional)" multiline rows={3} />
        <TextField control={control} name="name" id={`${id}-name`} label="Your name" autoComplete="name" description="Your name and review will be shown on the site. Your number and address will not." className="h-11" />
        <Button type="submit" size="lg" variant="outline" className="h-11" disabled={send.isPending}>{send.isPending && <Spinner />} Send review</Button>
      </FieldGroup>
    </form>
  );
}
