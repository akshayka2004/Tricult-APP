import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Covers the app's plain logic; screens are exercised in the web build and on devices.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  esbuild: { tsconfigRaw: "{}" },
  oxc: false,
});
