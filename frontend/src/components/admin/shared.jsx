"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OptionSelect } from "@/components/form-fields";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, authClient } from "@/lib/api";
import { num } from "@/lib/format";

export const useAdmin = (path, params, enabled = true) =>
  useQuery({ queryKey: ["admin", path, params], queryFn: () => api.get(`/admin/${path}`, { params }), placeholderData: (old) => old, enabled });

export const useMe = () => authClient.useSession().data?.user;
export const useIsOwner = () => useMe()?.role === "owner";

// একবারে কয়টি সারি আসবে, এই ব্রাউজারে মনে থাকে
const PER_PAGE = { 10: "10", 20: "20", 50: "50", 100: "100" };
const usePerPage = create(persist((set) => ({ limit: 20, setLimit: (limit) => set({ limit }) }), { name: "admin-per-page" }));

// cursor pagination: প্রতিটি অংশের শেষ id দিয়ে পরের অংশ আসে, নিচে নামলে নিজে থেকেই
export function useAdminList(path, params, enabled = true) {
  const limit = usePerPage((s) => s.limit);
  return useInfiniteQuery({
    queryKey: ["admin", path, params, limit],
    queryFn: ({ pageParam }) => api.get(`/admin/${path}`, { params: { ...params, limit, cursor: pageParam } }),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
    placeholderData: (old) => old,
    select: (data) => ({ items: data.pages.flatMap((p) => p.items), total: data.pages[0].total }),
  });
}

// তালিকার নিচে: কয়টি দেখা যাচ্ছে, একবারে কয়টি, আর শেষে পৌঁছালে বাকিগুলো আনে
export function ListFooter({ query }) {
  const { limit, setLimit } = usePerPage();
  const end = useRef(null);
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  useEffect(() => {
    const el = end.current;
    if (!el || !hasNextPage) return;
    const watcher = new IntersectionObserver(([e]) => e.isIntersecting && !isFetchingNextPage && fetchNextPage(), { rootMargin: "400px" });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);
  if (!data?.total) return null;
  return (
    <>
      <div ref={end} className="flex justify-center py-2">
        {hasNextPage ? (
          <Button variant="outline" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>{isFetchingNextPage ? <><Spinner /> Loading</> : "Load more"}</Button>
        ) : data.total > limit && <p className="text-sm text-muted-foreground">That&apos;s all {num(data.total)}</p>}
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t bg-card/95 px-4 py-2 text-sm backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <span>Showing <b>{num(data.items.length)}</b> of <b>{num(data.total)}</b></span>
        <label className="flex items-center gap-2 text-muted-foreground">
          Per page
          <OptionSelect options={PER_PAGE} value={String(limit)} onChange={(v) => setLimit(Number(v))} aria-label="Rows per page" className="h-8 w-20" />
        </label>
      </div>
    </>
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
export function PagedList({ path, labels, byDate, start = "ALL", children }) {
  const [filter, setFilter] = useState({ status: start, q: "", date: "" });
  const { status, q, date } = filter;
  const query = useAdminList(path, { q: q || undefined, date: date || undefined, status: status === "ALL" ? undefined : status });
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
        <div className="max-w-full overflow-x-auto">
          <Tabs value={status} onValueChange={(s) => setFilter({ ...filter, status: s })}>
            <TabsList>
              {Object.entries({ ALL: "All", ...labels }).map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <Input type="search" value={q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} placeholder="Order code, phone number or name" aria-label="Search orders by code, phone or name" className="h-9 w-full sm:w-80 lg:ml-auto" />
        {byDate && (
          <label className="flex items-center gap-2 text-sm">Deliver on <Input type="date" value={date} onChange={(e) => setFilter({ ...filter, date: e.target.value })} className="h-9 w-40" /></label>
        )}
      </div>
      <Loadable query={query}>
        {(data) => (
          <>
            {data.items.length ? children(data.items) : <p className="rounded-xl border border-dashed bg-card py-12 text-center text-muted-foreground">No orders here</p>}
            <ListFooter query={query} />
          </>
        )}
      </Loadable>
    </>
  );
}

// কম্বোর স্টক ও খরচ ভেতরের ফল থেকে, তাই এখানে শুধু দেখানো হয়
// ক্যাটাগরির নাম বড়টাসহ: "দেশি ফল › আম"
export const categoryOptions = (categories) => {
  const name = (c) => { const parent = categories.find((x) => x.id === c.parentId); return parent ? `${parent.name} › ${c.name}` : c.name; };
  return categoryTree(categories).map((c) => [c.id, name(c)]);
};
export const categoryTree = (categories) => categories.filter((c) => !c.parentId).flatMap((c) => [c, ...categories.filter((x) => x.parentId === c.id)]);

const STATES = { all: "All fruits", priced: "With a price", unpriced: "Needs a price", hidden: "Hidden" };
const hasPrice = (p) => p.variants.some((v) => v.isActive && v.price > 0);
const matches = {
  all: () => true,
  priced: hasPrice,
  unpriced: (p) => p.isActive && !hasPrice(p),
  hidden: (p) => !p.isActive,
};

// শতাধিক ফলের তালিকায় খোঁজার জন্য
export function useFruitFilter(start = "all") {
  const [q, setQ] = useState("");
  const [state, setState] = useState(start);
  const word = q.trim().toLowerCase();
  const filter = (products) => products.filter((p) => matches[state](p) && (!word || `${p.name} ${p.slug} ${p.category.name}`.toLowerCase().includes(word)));
  const bar = (
    <div className="flex flex-wrap gap-2">
      <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fruits" aria-label="Search fruits" className="h-9 w-56" />
      <OptionSelect options={STATES} value={state} onChange={setState} aria-label="Show" className="h-9 w-40" />
    </div>
  );
  return [filter, bar];
}

export const comboCost = (p) => p.components.reduce((n, c) => n + Number(c.component.unitCost) * Number(c.quantity), 0);
export const comboStock = (p) => {
  const limits = p.components.filter((c) => !c.component.preorder).map((c) => Math.floor(Number(c.component.stock) / Number(c.quantity)));
  return limits.length ? Math.max(0, Math.min(...limits)) : null;
};
