"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecentStock {
  symbol: string;
  name?: string;
}

interface RecentState {
  items: RecentStock[];
  visit: (item: RecentStock) => void;
  clear: () => void;
}

const MAX = 8;

/** Stocks opened most recently, newest first. Kept only in this browser. */
export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      visit: (item) =>
        set((s) => {
          const first = s.items[0];
          if (first && first.symbol === item.symbol && first.name === item.name) return s;
          return { items: [item, ...s.items.filter((x) => x.symbol !== item.symbol)].slice(0, MAX) };
        }),
      clear: () => set({ items: [] }),
    }),
    { name: "ift-recent" }
  )
);
