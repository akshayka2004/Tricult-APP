import { createJSONStorage } from "zustand/middleware";
import { storage } from "@/services/storage";

export const persisted = createJSONStorage<any>(() => storage);
