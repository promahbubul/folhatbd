"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { LogoMark } from "@/components/shop/logo";
import { authClient } from "@/lib/api";

export default function Login() {
  const { data: session } = authClient.useSession();
  // আগে থেকেই লগইন থাকলে সরাসরি অ্যাডমিনে
  useEffect(() => {
    if (session) window.location.replace("/admin");
  }, [session]);
  const { control, handleSubmit } = useForm({ defaultValues: { email: "", password: "" } });
  const login = useMutation({
    mutationFn: async (values) => {
      const { error } = await authClient.signIn.email(values);
      if (!error) return;
      if (error.status === 429) throw new Error("Too many attempts. Try again shortly.");
      throw new Error(error.status < 500 ? "Wrong email or password" : "Server problem. Try again.");
    },
    // পুরো পেজ লোড, নইলে জমে থাকা "লগইন নেই" সেশন দেখে আবার এখানেই ফেরত আসে
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    onSuccess: () => window.location.assign("/admin"),
  });
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/60 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center"><LogoMark className="mx-auto size-11" /><CardTitle className="mt-2 text-xl">Folhat BD admin</CardTitle><p className="text-sm text-muted-foreground">Log in to manage orders and stock</p></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((v) => login.mutate(v))}>
            <FieldGroup>
              <TextField control={control} name="email" label="Email" type="email" autoComplete="username" required className="h-10" />
              <TextField control={control} name="password" label="Password" type="password" autoComplete="current-password" required className="h-10" />
              {login.isError && <p role="alert" className="text-sm text-destructive">{login.error.message}</p>}
              <Button type="submit" size="lg" className="h-10" disabled={login.isPending}>{login.isPending && <Spinner />} Log in</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
