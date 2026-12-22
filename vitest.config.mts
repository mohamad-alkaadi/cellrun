import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { exclude: ["node_modules/**", "dist/**", "tests/e2e/**"], environment: "node", testTimeout: 20000, maxWorkers: 4 },
});
