import { create } from "zustand";
import { persist } from "zustand/middleware";

const KEEP = 5;

// এই ব্রাউজার থেকে দেওয়া শেষ কয়েকটি অর্ডার, যাতে কোড মনে না রাখলেও আবার অর্ডার করা যায়
export const useRecentOrders = create(
  persist(
    (set) => ({
      orders: [],
      remember: (order) => set(({ orders }) => ({ orders: [order, ...orders.filter((o) => o.code !== order.code)].slice(0, KEEP) })),
      clear: () => set({ orders: [] }),
    }),
    { name: "folhat-orders", partialize: ({ orders }) => ({ orders }) },
  ),
);
