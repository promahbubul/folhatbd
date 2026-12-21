"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConfirmDelete, Loadable, useAdmin, useSave } from "@/components/admin/shared";
import { SwitchField, TextField } from "@/components/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { num } from "@/lib/format";

function CategoryForm({ category, onDone }) {
  const { control, handleSubmit } = useForm({ defaultValues: category ?? { name: "", slug: "", sortOrder: 0, isActive: true } });
  const save = useSave((v) => (category ? api.put(`/admin/categories/${category.id}`, v) : api.post("/admin/categories", v)), { onSuccess: onDone });
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FieldGroup>
        <TextField control={control} name="name" label="Name" required />
        <TextField control={control} name="slug" label="Link name (English)" placeholder="deshi" pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and hyphens" required />
        <TextField control={control} name="sortOrder" label="Order (lowest first)" type="number" />
        <SwitchField control={control} name="isActive" label="Show on site" />
        <Button type="submit" size="lg" disabled={save.isPending}>Save</Button>
      </FieldGroup>
    </form>
  );
}

export default function Categories() {
  const query = useAdmin("categories");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const remove = useSave((id) => api.delete(`/admin/categories/${id}`), { message: "Deleted" });
  return (
    <>
      <Button size="lg" onClick={() => setEditing("new")}><Plus /> New category</Button>
      <Loadable query={query}>
        {(categories) => (
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Fruits</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{num(c._count.products)}</TableCell>
                  <TableCell><Badge variant={c.isActive ? "secondary" : "outline"}>{c.isActive ? "Live" : "Hidden"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-lg" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Pencil /></Button>
                    <Button variant="ghost" size="icon-lg" aria-label={`Delete ${c.name}`} onClick={() => setDeleting(c)}><Trash2 /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Loadable>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing === "new" ? "New category" : "Edit category"}</DialogTitle></DialogHeader>
          {editing && <CategoryForm category={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
