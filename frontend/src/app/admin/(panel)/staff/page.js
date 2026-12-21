"use client";

import { KeyRound, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Loadable, useAdmin, useMe, useSave } from "@/components/admin/shared";
import { OptionSelect, SelectField, TextField } from "@/components/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { ROLES } from "@/lib/format";

const passwordProps = { name: "password", type: "text", autoComplete: "off", minLength: 8, description: "At least 8 characters. They can change it later in My account.", required: true };

function StaffForm({ user, onDone }) {
  const { control, handleSubmit } = useForm({ defaultValues: user ? { password: "" } : { name: "", email: "", password: "", role: "rider" } });
  const save = useSave((v) => (user ? api.patch(`/admin/staff/${user.id}`, v) : api.post("/admin/staff", v)), { onSuccess: onDone });
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FieldGroup>
        {!user && (
          <>
            <TextField control={control} name="name" label="Name" required />
            <TextField control={control} name="email" label="Email" type="email" autoComplete="off" required />
            <SelectField control={control} name="role" label="Role" options={ROLES} />
          </>
        )}
        <TextField control={control} label={user ? "New password" : "Password"} {...passwordProps} />
        <Button type="submit" size="lg" disabled={save.isPending}>Save</Button>
      </FieldGroup>
    </form>
  );
}

export default function Staff() {
  const me = useMe();
  const query = useAdmin("staff");
  const [open, setOpen] = useState(null); // null, "new" বা user
  const change = useSave(({ id, ...data }) => api.patch(`/admin/staff/${id}`, data));
  return (
    <>
      <Button size="lg" onClick={() => setOpen("new")}><Plus /> New staff</Button>
      <ul className="max-w-prose list-disc space-y-1 pl-5 text-muted-foreground">
        <li>Owner: everything</li>
        <li>Order manager: orders, messages, buying list and wastage, without costs or profit</li>
        <li>Delivery person: only the deliveries given to them</li>
      </ul>
      <Loadable query={query}>
        {(users) => (
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Login</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell><span className="font-medium">{u.name}</span><br /><span className="text-muted-foreground">{u.email}</span></TableCell>
                  <TableCell>
                    {u.id === me?.id ? ROLES[u.role] : <OptionSelect options={ROLES} value={u.role} aria-label={`Role of ${u.name}`} disabled={change.isPending} onChange={(role) => role !== u.role && change.mutate({ id: u.id, role })} className="w-44" />}
                  </TableCell>
                  <TableCell><Badge variant={u.banned ? "outline" : "secondary"}>{u.banned ? "Off" : "On"}</Badge></TableCell>
                  <TableCell className="text-right">
                    {u.id !== me?.id && (
                      <>
                        <Button variant="ghost" onClick={() => setOpen(u)}><KeyRound /> New password</Button>
                        <Button variant="ghost" disabled={change.isPending} onClick={() => change.mutate({ id: u.id, banned: !u.banned })}>{u.banned ? "Turn on" : "Turn off"}</Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Loadable>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{open === "new" ? "New staff" : `New password for ${open?.name}`}</DialogTitle></DialogHeader>
          {open && <StaffForm user={open === "new" ? null : open} onDone={() => setOpen(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
