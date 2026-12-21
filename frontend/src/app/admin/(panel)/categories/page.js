"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { categoryTree, ConfirmDelete, Loadable, useAdmin, useSave } from "@/components/admin/shared";
import { SelectField, SwitchField, TextField } from "@/components/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { num } from "@/lib/format";

function CategoryForm({ category, categories, onDone }) {
  const { control, handleSubmit } = useForm({ defaultValues: { name: "", slug: "", sortOrder: 0, isActive: true, ...category, parentId: String(category?.parentId ?? 0) } });
  // ভেতরে অন্য ক্যাটাগরি থাকলে সেটা বড় ক্যাটাগরিই থাকে
  const isParent = categories.some((c) => c.parentId === category?.id);
  const parents = Object.fromEntries([[0, "None, this is a main category"], ...categories.filter((c) => !c.parentId && c.id !== category?.id).map((c) => [c.id, c.name])]);
  const save = useSave(({ parentId, ...rest }) => { const v = { ...rest, parentId: Number(parentId) || null }; return category ? api.put(`/admin/categories/${category.id}`, v) : api.post("/admin/categories", v); }, { onSuccess: onDone });
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FieldGroup>
        <TextField control={control} name="name" label="Name" required />
        <TextField control={control} name="slug" label="Link name (English)" placeholder="deshi" pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and hyphens" required />
        {!isParent && <SelectField control={control} name="parentId" label="Inside" options={parents} />}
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
              {categoryTree(categories).map((c) => (
                <TableRow key={c.id}>
                  <TableCell className={c.parentId ? "pl-8" : "font-semibold"}>{c.name}</TableCell>
                  <TableCell>{num([c, ...categories.filter((x) => x.parentId === c.id)].reduce((n, x) => n + x._count.products, 0))}</TableCell>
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
          {editing && <CategoryForm categories={query.data} category={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
