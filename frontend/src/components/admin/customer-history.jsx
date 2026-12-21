"use client";

import { Ban } from "lucide-react";
import { useState } from "react";
import { useSave } from "@/components/admin/shared";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export function CustomerHistory({ phone, customer: c }) {
  const [asking, setAsking] = useState(false);
  const block = useSave(() => api.post("/admin/blocked", { phone }), { message: "Number blocked" });
  const unblock = useSave(() => api.delete(`/admin/blocked/${phone}`), { message: "Number unblocked" });
  const risky = c.blocked || c.cancelled > c.delivered;
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-sm">
      <span className={cn(risky ? "font-medium text-destructive" : "text-muted-foreground")}>
        {c.blocked ? "Blocked number" : c.total > 1 ? `${c.total} orders: ${c.delivered} delivered, ${c.cancelled} cancelled` : "First order"}
      </span>
      {c.blocked ? (
        <Button size="sm" variant="ghost" onClick={() => unblock.mutate()}>Unblock</Button>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setAsking(true)}><Ban /> Block</Button>
      )}
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {phone}?</AlertDialogTitle>
            <AlertDialogDescription>This number won&apos;t be able to place online orders. You can unblock it at any time.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { block.mutate(); setAsking(false); }}>Block number</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
