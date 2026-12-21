"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, authClient } from "@/lib/api";
import { num } from "@/lib/format";

export const useAdmin = (path, params) =>
  useQuery({ queryKey: ["admin", path, params], queryFn: () => api.get(`/admin/${path}`, { params }), placeholderData: (old) => old });

export const useMe = () => authClient.useSession().data?.user;
export const useIsOwner = () => useMe()?.role === "owner";

export function Pager({ data, page, onChange }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>{num(data.total)} total</span>
      <div className="flex items-center gap-3">
        <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
        <span>{num(page)} / {num(data.pages)}</span>
        <Button variant="outline" disabled={page >= data.pages} onClick={() => onChange(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

// সফল হলে অ্যাডমিনের সব তালিকা নতুন করে আনে
export function useSave(mutationFn, { message = "Saved", onSuccess } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (...args) => {
      toast.success(message);
      onSuccess?.(...args);
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => client.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function Loadable({ query, children }) {
  if (query.isError) return <p role="alert" className="text-destructive">{query.error.message}</p>;
  if (!query.data) return <Skeleton className="h-64 w-full" />;
  return children(query.data);
}

export function ConfirmDelete({ target, onClose, onConfirm }) {
  return (
    <AlertDialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &quot;{target?.name}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>This can&apos;t be undone. Past orders keep their details.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => { onConfirm(target.id); onClose(); }}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const VARIANTS = { NEW: "default", CANCELLED: "destructive", DELIVERED: "secondary" };
export const StatusBadge = ({ status, labels }) => <Badge variant={VARIANTS[status] ?? "outline"}>{labels[status]}</Badge>;

// অর্ডার ও কাস্টম অর্ডার দুই তালিকার ফিল্টার, সার্চ ও পেজ বদল
export function PagedList({ path, labels, byDate, children }) {
  const [filter, setFilter] = useState({ page: 1, status: "ALL", q: "", date: "" });
  const { page, status, q, date } = filter;
  const query = useAdmin(path, { page, q: q || undefined, date: date || undefined, status: status === "ALL" ? undefined : status });
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="max-w-full overflow-x-auto">
          <Tabs value={status} onValueChange={(s) => setFilter({ ...filter, page: 1, status: s })}>
            <TabsList>
              {Object.entries({ ALL: "All", ...labels }).map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <Input type="search" value={q} onChange={(e) => setFilter({ ...filter, page: 1, q: e.target.value })} placeholder="Code, mobile or name" aria-label="Search orders" className="h-9 max-w-xs" />
        {byDate && (
          <label className="flex items-center gap-2 text-sm">Deliver on <Input type="date" value={date} onChange={(e) => setFilter({ ...filter, page: 1, date: e.target.value })} className="h-9 w-40" /></label>
        )}
      </div>
      <Loadable query={query}>
        {(data) => (
          <>
            {data.items.length ? children(data.items) : <p className="py-10 text-center text-muted-foreground">No orders here</p>}
            <Pager data={data} page={page} onChange={(p) => setFilter({ ...filter, page: p })} />
          </>
        )}
      </Loadable>
    </>
  );
}

// কম্বোর স্টক ও খরচ ভেতরের ফল থেকে, তাই এখানে শুধু দেখানো হয়
export const comboCost = (p) => p.components.reduce((n, c) => n + Number(c.component.unitCost) * Number(c.quantity), 0);
export const comboStock = (p) => {
  const limits = p.components.filter((c) => !c.component.preorder).map((c) => Math.floor(Number(c.component.stock) / Number(c.quantity)));
  return limits.length ? Math.max(0, Math.min(...limits)) : null;
};
