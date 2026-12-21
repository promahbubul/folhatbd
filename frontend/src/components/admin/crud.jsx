"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConfirmDelete, Loadable, useAdmin, useSave } from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

function RecordForm({ path, record, empty, fields, onDone }) {
  const { control, handleSubmit } = useForm({ defaultValues: record ?? empty });
  const save = useSave((v) => (record ? api.put(`/admin/${path}/${record.id}`, v) : api.post(`/admin/${path}`, v)), { onSuccess: onDone });
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FieldGroup>
        {fields(control)}
        <Button type="submit" size="lg" disabled={save.isPending}>Save</Button>
      </FieldGroup>
    </form>
  );
}

// তালিকা, নতুন, বদল ও মোছা। empty না দিলে "নতুন" ও "মোছা" থাকে না।
// columns: [["শিরোনাম", (record) => node]], fields: (control) => node
export function Crud({ path, noun, empty, columns, fields, nameOf }) {
  const query = useAdmin(path);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const remove = useSave((id) => api.delete(`/admin/${path}/${id}`), { message: "Deleted" });
  return (
    <>
      {empty && <Button size="lg" onClick={() => setEditing("new")}><Plus /> New {noun}</Button>}
      <Loadable query={query}>
        {(records) => (
          <Table>
            <TableHeader><TableRow>{columns.map(([label]) => <TableHead key={label}>{label}</TableHead>)}<TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {records.map((r) => (
                <TableRow key={r.id}>
                  {columns.map(([label, render]) => <TableCell key={label} className="whitespace-normal">{render(r)}</TableCell>)}
                  <TableCell><Badge variant={r.isActive ? "secondary" : "outline"}>{r.isActive ? "Live" : "Hidden"}</Badge></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-lg" aria-label={`Edit ${nameOf(r)}`} onClick={() => setEditing(r)}><Pencil /></Button>
                    {empty && <Button variant="ghost" size="icon-lg" aria-label={`Delete ${nameOf(r)}`} onClick={() => setDeleting({ id: r.id, name: nameOf(r) })}><Trash2 /></Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Loadable>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? `New ${noun}` : `Edit ${noun}`}</DialogTitle></DialogHeader>
          {editing && <RecordForm path={path} record={editing === "new" ? null : editing} empty={empty} fields={fields} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
