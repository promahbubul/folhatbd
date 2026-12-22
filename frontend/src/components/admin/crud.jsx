"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConfirmDelete, ListFooter, Loadable, useAdmin, useAdminList, useSave } from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

function RecordForm({ path, record, empty, fields, toBody, onDone }) {
  const { control, handleSubmit } = useForm({ defaultValues: record ?? empty });
  const save = useSave((v) => (record ? api.put(`/admin/${path}/${record.id}`, toBody(v)) : api.post(`/admin/${path}`, toBody(v))), { onSuccess: onDone });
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
// paged: সার্ভার পেজ করে পাঠায়। toForm: রেকর্ড থেকে ফর্মের মান। toBody: ফর্ম থেকে যা পাঠানো হয়।
export function Crud({ path, noun, empty, columns, fields, nameOf, paged, canEdit = true, canDelete = !!empty, toForm = (r) => r, toBody = (v) => v }) {
  // hook শর্তে ডাকা যায় না, তাই দুটোই থাকে, যেটা লাগে সেটাই চলে
  const list = useAdminList(path, undefined, paged);
  const all = useAdmin(path, undefined, !paged);
  const query = paged ? list : all;
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const remove = useSave((id) => api.delete(`/admin/${path}/${id}`), { message: "Deleted" });
  return (
    <>
      {empty && <Button size="lg" onClick={() => setEditing("new")}><Plus /> New {noun}</Button>}
      <Loadable query={query}>
        {(data) => {
          const records = paged ? data.items : data;
          if (!records.length) return <p className="py-10 text-center text-muted-foreground">Nothing here yet</p>;
          const hasStatus = "isActive" in records[0];
          return (
            <>
              <Table>
                <TableHeader><TableRow>{columns.map(([label]) => <TableHead key={label}>{label}</TableHead>)}{hasStatus && <TableHead>Status</TableHead>}<TableHead /></TableRow></TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      {columns.map(([label, render]) => <TableCell key={label} className="whitespace-normal">{render(r)}</TableCell>)}
                      {hasStatus && <TableCell><Badge variant={r.isActive ? "secondary" : "outline"}>{r.isActive ? "Live" : "Hidden"}</Badge></TableCell>}
                      <TableCell className="text-right whitespace-nowrap">
                        {canEdit && <Button variant="ghost" size="icon-lg" aria-label={`Edit ${nameOf(r)}`} onClick={() => setEditing(r)}><Pencil /></Button>}
                        {canDelete && <Button variant="ghost" size="icon-lg" aria-label={`Delete ${nameOf(r)}`} onClick={() => setDeleting({ id: r.id, name: nameOf(r) })}><Trash2 /></Button>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {paged && <ListFooter query={query} />}
            </>
          );
        }}
      </Loadable>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? `New ${noun}` : `Edit ${noun}`}</DialogTitle></DialogHeader>
          {editing && <RecordForm path={path} record={editing === "new" ? null : toForm(editing)} empty={empty} fields={fields} toBody={toBody} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
