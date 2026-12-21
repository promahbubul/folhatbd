"use client";

import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useMe } from "@/components/admin/shared";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/api";
import { ROLES } from "@/lib/format";

export default function Account() {
  const me = useMe();
  const { control, handleSubmit, reset } = useForm({ defaultValues: { currentPassword: "", newPassword: "" } });
  const save = useMutation({
    mutationFn: async (v) => {
      const { error } = await authClient.changePassword({ ...v, revokeOtherSessions: true });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Password changed. Other devices were logged out.");
      reset();
    },
    onError: (err) => toast.error(err.message),
  });
  return (
    <div className="max-w-md space-y-6">
      <div>
        <p className="text-lg font-semibold">{me?.name}</p>
        <p className="text-muted-foreground">{me?.email}, {ROLES[me?.role]}</p>
      </div>
      <form onSubmit={handleSubmit((v) => save.mutate(v))}>
        <FieldGroup>
          <TextField control={control} name="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
          <TextField control={control} name="newPassword" label="New password" type="password" autoComplete="new-password" minLength={8} description="At least 8 characters" required />
          <Button type="submit" size="lg" disabled={save.isPending}>Change password</Button>
        </FieldGroup>
      </form>
    </div>
  );
}
