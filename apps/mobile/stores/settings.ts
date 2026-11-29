import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persisted } from "./persist";

interface State {
  onboarded: boolean;
  /** Anonymous usage counts, off until the person switches them on. */
  shareUsage: boolean;
  finishOnboarding: () => void;
  setShareUsage: (value: boolean) => void;
}

export const useSettings = create<State>()(
  persist(
    (set) => ({
      onboarded: false,
      shareUsage: false,
      finishOnboarding: () => set({ onboarded: true }),
      setShareUsage: (shareUsage) => set({ shareUsage }),
    }),
    { name: "tricult.settings.v2", storage: persisted },
  ),
);
