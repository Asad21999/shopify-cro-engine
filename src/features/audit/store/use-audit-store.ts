import { create } from "zustand";

interface AuditUiState {
  query: string;
  category: string;
  sortBy: "priority" | "confidence";
  setQuery: (query: string) => void;
  setCategory: (category: string) => void;
  setSortBy: (sortBy: "priority" | "confidence") => void;
  reset: () => void;
}

export const useAuditStore = create<AuditUiState>((set) => ({
  query: "",
  category: "All",
  sortBy: "priority",
  setQuery: (query) => set({ query }),
  setCategory: (category) => set({ category }),
  setSortBy: (sortBy) => set({ sortBy }),
  reset: () =>
    set({
      query: "",
      category: "All",
      sortBy: "priority",
    }),
}));
