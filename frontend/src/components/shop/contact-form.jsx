"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { messageSchema } from "@/lib/schemas";

export function ContactForm() {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(messageSchema), defaultValues: { name: "", phone: "", body: "" } });
  const send = useMutation({ mutationFn: (v) => api.post("/messages", v), onError: (err) => toast.error(err.message) });
  if (send.isSuccess) return <p role="status" className="border-l-4 border-primary bg-muted p-4">We got your message and will call you back.</p>;
  return (
    <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField control={control} name="name" label="Your name" autoComplete="name" className="h-11" />
          <TextField control={control} name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="h-11" />
        </div>
        <TextField control={control} name="body" label="Message" multiline rows={5} />
        <Button type="submit" size="lg" className="h-11 w-fit px-6 text-base" disabled={send.isPending}>{send.isPending && <Spinner />} Send message</Button>
      </FieldGroup>
    </form>
  );
}
