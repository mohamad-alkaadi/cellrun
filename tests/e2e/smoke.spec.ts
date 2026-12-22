import { test, expect } from "./fixtures";
import { cells, editor, openApp, outputOf, selectLanguage, waitForHome } from "./helpers";

/** Runs against both `next start` and (E2E_DEV=1) `next dev`; the error gate catches dev-CSP `unsafe-eval` violations. */
test("@smoke home page loads with zero console errors", async ({ page }) => {
  await page.goto("/");
  await waitForHome(page);
  await expect(page.getByLabel("Start a new notebook").getByRole("button")).toHaveCount(8);
  await page.getByRole("button", { name: "Shortcuts" }).click();
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
});

test("@smoke notebook page loads, runs a cell with Shift+Enter, zero console errors", async ({ page }) => {
  await openApp(page);
  await selectLanguage(page, "javascript");
  await editor(page, 0).fill('console.log("smoke");');
  await editor(page, 0).focus();
  await page.keyboard.press("Shift+Enter");
  await expect(outputOf(page, 0).getByLabel("stdout")).toHaveText("smoke");
  await expect(cells(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Shortcuts" }).click();
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
});
