import { test as base, expect, type Page } from "@playwright/test";

/** Collects console.error / pageerror output (hydration mismatches, CSP violations, uncaught exceptions). */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

/** Test with an automatic zero-error gate: any console.error or pageerror fails the test. */
export const test = base.extend<{ errorGate: void }>({
  errorGate: [
    async ({ page }, use) => {
      const errors = watchErrors(page);
      await use();
      expect(errors, "console errors / page errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
