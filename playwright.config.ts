import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const dev = process.env.E2E_DEV === "1";
const port = dev ? 3101 : 3100;
/** Notebooks created by the tests live here, never in the real ~/CellRun. */
export const E2E_WORKSPACE = path.join(os.tmpdir(), "cellrun-e2e-workspace");

/** Real-browser E2E suite. Production server by default (`next start`); E2E_DEV=1 runs the smoke test on `next dev`. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  testMatch: dev ? /smoke\.spec\.ts/ : /.*\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    acceptDownloads: true,
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: dev ? `npx next dev -p ${port}` : `npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    env: { CELLRUN_WORKSPACE: E2E_WORKSPACE },
    timeout: 120_000,
  },
});
