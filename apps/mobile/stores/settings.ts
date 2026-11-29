import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persisted } from "./persist";

interface State {
  onboarded: boolean;
  /** Anonymous usage counts. No identifiers are sent either way. */
  shareUsage: boolean;
  finishOnboarding: () => void;
  setShareUsage: (value: boolean) => void;
}

export const useSettings = create<State>()(
  persist(
    (set) => ({
      onboarded: false,
      shareUsage: true,
      finishOnboarding: () => set({ onboarded: true }),
      setShareUsage: (shareUsage) => set({ shareUsage }),
    }),
    { name: "tricult.settings.v1", storage: persisted },
  ),
);
