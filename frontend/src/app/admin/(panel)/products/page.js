"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { comboStock, ConfirmDelete, Loadable, useAdmin, useFruitFilter, useSave } from "@/components/admin/shared";
import { FruitImage } from "@/components/shop/fruit-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { qty, taka } from "@/lib/format";

export default function Products() {
  const query = useAdmin("products");
  const categories = useAdmin("categories");
  const [filter, filterBar] = useFruitFilter();
  const [editing, setEditing] = useState(null); // null, "new" বা product
  const [deleting, setDeleting] = useState(null);
  const remove = useSave((id) => api.delete(`/admin/products/${id}`), { message: "Deleted" });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {filterBar}
        <Button size="lg" onClick={() => setEditing("new")} disabled={!categories.data?.length}><Plus /> New fruit</Button>
      </div>
      <Loadable query={query}>
        {(products) => (
          <Table>
            <TableHeader><TableRow><TableHead>Fruit</TableHead><TableHead>Category</TableHead><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {filter(products).map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3"><FruitImage src={p.images[0]?.url} alt="" className="size-11 rounded-md" /><span className="font-medium">{p.name}</span></div>
                  </TableCell>
                  <TableCell>{p.category.name}</TableCell>
                  <TableCell>{p.variants[0] && (p.variants[0].price ? `${taka(p.variants[0].price)} / ${p.variants[0].label}` : <span className="text-muted-foreground">On request</span>)}</TableCell>
                  <TableCell>{p.components.length ? <>{comboStock(p) === null ? "Any" : qty(comboStock(p), p.unit)}<br /><span className="text-sm text-muted-foreground">from its fruits</span></> : qty(p.stock, p.unit)}</TableCell>
                  <TableCell><Badge variant={p.isActive ? "secondary" : "outline"}>{p.isActive ? "Live" : "Hidden"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-lg" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil /></Button>
                    <Button variant="ghost" size="icon-lg" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}><Trash2 /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Loadable>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? "New fruit" : "Edit fruit"}</DialogTitle></DialogHeader>
          {editing && <ProductForm product={editing === "new" ? null : editing} categories={categories.data ?? []} products={query.data} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDelete target={deleting} onClose={() => setDeleting(null)} onConfirm={remove.mutate} />
    </>
  );
}
