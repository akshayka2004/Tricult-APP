/** SQLite-backed key-value store: survives restarts and holds the whole content bundle. */
import Storage from "expo-sqlite/kv-store";

export const storage = {
  getItem: (key: string): Promise<string | null> => Storage.getItem(key),
  async setItem(key: string, value: string): Promise<void> {
    await Storage.setItem(key, value);
  },
  async removeItem(key: string): Promise<void> {
    await Storage.removeItem(key);
  },
};
