import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const dev = process.env.E2E_DEV === "1";
const port = dev ? 3101 : 3100;
const host = dev ? "localhost" : "127.0.0.1";
/** Notebooks created by the tests live here, never in the real ~/CellRun. */
export const E2E_WORKSPACE = path.join(os.tmpdir(), "cellrun-e2e-workspace");

/** Real-browser E2E suite. Production standalone server by default; E2E_DEV=1 runs the smoke and editor specs on `next dev`. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  testMatch: dev ? /(smoke|editor|theme|line-edit|editor-assist|vim-shortcuts|cell-gap|markdown|cell-output)\.spec\.ts/ : /.*\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL: `http://${host}:${port}`,
    trace: "retain-on-failure",
    acceptDownloads: true,
    ...devices["Desktop Chrome"],
  },
  webServer: {
    // Production mode runs the same standalone bundle the `cellrun` CLI ships (needs `npm run build` first).
    command: dev ? `npx next dev -p ${port}` : "node dist/standalone/server.js",
    url: `http://${host}:${port}`,
    reuseExistingServer: false,
    env: { CELLRUN_WORKSPACE: E2E_WORKSPACE, PORT: String(port), HOSTNAME: host },
    timeout: 120_000,
  },
});
