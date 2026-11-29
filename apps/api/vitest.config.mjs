import { defineConfig } from "vitest/config";

// Tests run against the compiled API in dist/, with a separate database.
export default defineConfig({
  test: { fileParallelism: false, testTimeout: 30_000, hookTimeout: 120_000 },
});
