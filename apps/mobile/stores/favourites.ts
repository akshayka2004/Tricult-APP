/** Saved items live on the device. The shape is ready to sync to an account later. */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { track } from "@/services/analytics";
import { persisted } from "./persist";

export type FavouriteKind = "activity" | "culture" | "business" | "mapPoint";

export interface Favourite {
  kind: FavouriteKind;
  id: string;
  eventId: string;
  savedAt: string;
}

interface State {
  items: Favourite[];
  toggle: (kind: FavouriteKind, id: string, eventId: string) => void;
  remove: (ids: readonly string[]) => void;
  clear: () => void;
}

export const useFavourites = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      toggle(kind, id, eventId) {
        const saved = get().items.some((f) => f.id === id);
        track(saved ? "favourite_remove" : "favourite_add", id);
        set({
          items: saved
            ? get().items.filter((f) => f.id !== id)
            : [...get().items, { kind, id, eventId, savedAt: new Date().toISOString() }],
        });
      },
      remove: (ids) => set({ items: get().items.filter((f) => !ids.includes(f.id)) }),
      clear: () => set({ items: [] }),
    }),
    { name: "tricult.favourites.v1", storage: persisted },
  ),
);

export const useIsSaved = (id: string) => useFavourites((s) => s.items.some((f) => f.id === id));
