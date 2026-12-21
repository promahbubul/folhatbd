import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";

const MAX = 100;

export const useCart = create(
  persist(
    (set) => ({
      items: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (item, quantity = 1) =>
        set(({ items }) => {
          const found = items.find((i) => i.variantId === item.variantId);
          return {
            items: found
              ? items.map((i) => (i === found ? { ...i, ...item, quantity: Math.min(MAX, i.quantity + quantity) } : i))
              : [...items, { ...item, quantity }],
          };
        }),
      setQuantity: (variantId, quantity) =>
        set(({ items }) => ({ items: items.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(MAX, quantity) } : i)) })),
      remove: (variantId) => set(({ items }) => ({ items: items.filter((i) => i.variantId !== variantId) })),
      clear: () => set({ items: [] }),
    }),
    { name: "folhat-cart", partialize: ({ items }) => ({ items }) },
  ),
);

export const toCartItem = (product, variant) => ({
  variantId: variant.id,
  name: product.name,
  slug: product.slug,
  image: product.images[0]?.url,
  label: variant.label,
  price: variant.price,
});

const noop = () => () => {};
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

// কার্ট ব্রাউজারে জমা থাকে, এর মধ্যে দাম বা স্টক বদলাতে পারে। তাই সার্ভারের বর্তমান দাম মিলিয়ে দেখানো হয়।
export function useCartLines() {
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => api.get("/products"),
    enabled: hydrated && items.length > 0,
  });

  const lines = (hydrated ? items : []).map((item) => {
    if (!products) return { ...item, stock: MAX };
    const variant = products.find((p) => p.slug === item.slug)?.variants.find((v) => v.id === item.variantId);
    return { ...item, price: variant?.price ?? item.price, stock: variant?.stock ?? 0 };
  });
  return {
    hydrated,
    lines,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + l.price * l.quantity, 0),
    hasProblem: lines.some((l) => l.quantity > l.stock),
  };
}
