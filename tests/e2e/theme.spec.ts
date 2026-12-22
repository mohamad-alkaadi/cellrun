import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import { createNotebook, openApp, waitForHome, waitForNotebook } from "./helpers";

const DARK = { canvas: "rgb(17, 18, 16)", editorBg: "rgb(23, 25, 22)", editorInk: "rgb(232, 229, 220)" };
const LIGHT = { canvas: "rgb(244, 241, 234)", editorBg: "rgb(251, 249, 244)", editorInk: "rgb(25, 24, 21)" };

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const toggle = (page: Page) => page.getByRole("button", { name: /^Switch to (light|dark) mode$/ });
const css = (page: Page, selector: string, prop: "backgroundColor" | "color") =>
  page.locator(selector).first().evaluate((el, p) => getComputedStyle(el)[p as "color"], prop);

test.describe("theme", () => {
  test("Home: dark -> light -> dark, persisted by cookie, server-rendered (no flash)", async ({ page }) => {
    await page.goto("/");
    await waitForHome(page);
    expect(await theme(page)).toBe("dark");
    expect(await css(page, "body", "backgroundColor")).toBe(DARK.canvas);
    await toggle(page).click();
    expect(await theme(page)).toBe("light");
    expect(await css(page, "body", "backgroundColor")).toBe(LIGHT.canvas);
    await page.reload();
    expect(await theme(page)).toBe("light");
    expect(await page.request.get("/").then((r) => r.text())).toContain('data-theme="light"');
    await waitForHome(page);
    await toggle(page).click();
    expect(await theme(page)).toBe("dark");
    await page.reload();
    expect(await theme(page)).toBe("dark");
    expect((await page.context().cookies()).find((c) => c.name === "cellrun_theme")?.value).toBe("dark");
  });

  test("Notebook: CodeMirror colours switch light/dark in place and survive a reload", async ({ page }) => {
    await openApp(page, "c");
    await page.locator(".cm-content").first().fill("int x = 1;");
    expect(await theme(page)).toBe("dark");
    expect(await css(page, ".cm-editor", "backgroundColor")).toBe(DARK.editorBg);
    expect(await css(page, ".cm-content", "color")).toBe(DARK.editorInk);
    await toggle(page).click();
    expect(await theme(page)).toBe("light");
    await expect.poll(() => css(page, ".cm-editor", "backgroundColor")).toBe(LIGHT.editorBg);
    expect(await css(page, ".cm-content", "color")).toBe(LIGHT.editorInk);
    await expect(page.locator(".cm-content").first()).toContainText("int x = 1;");
    await page.reload();
    await waitForNotebook(page);
    expect(await theme(page)).toBe("light");
    expect(await css(page, ".cm-editor", "backgroundColor")).toBe(LIGHT.editorBg);
    await toggle(page).click();
    await expect.poll(() => css(page, ".cm-editor", "backgroundColor")).toBe(DARK.editorBg);
  });

  test("an invalid cookie value falls back to dark", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "cellrun_theme", value: "purple", url: baseURL! }]);
    await page.goto("/");
    expect(await theme(page)).toBe("dark");
  });

  test("the 404 page follows the cookie's theme", async ({ browser, baseURL }) => {
    // A 404 navigation always logs "Failed to load resource", so this page lives outside the zero-console-error gate.
    const context = await browser.newContext({ baseURL });
    await context.addCookies([{ name: "cellrun_theme", value: "light", url: baseURL! }]);
    const other = await context.newPage();
    await other.goto("/notebook/nb-00000000-0000-0000-0000-000000000000");
    await expect(other.getByText("Notebook not found")).toBeVisible();
    expect(await theme(other)).toBe("light");
    expect(await css(other, "body", "backgroundColor")).toBe(LIGHT.canvas);
    await context.close();
  });

  test("Save copy is gone from the File menu; Save, Export and Import stay", async ({ page }) => {
    await openApp(page, "c");
    await expect(page.getByRole("button", { name: /save copy/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export .json" })).toBeVisible();
    await expect(page.getByLabel("Import .json")).toHaveCount(1);
  });
});

const SIZES = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const mode of ["dark", "light"]) {
  for (const size of SIZES) {
    test(`no horizontal overflow in ${mode} mode at ${size.name} (${size.width}x${size.height})`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "cellrun_theme", value: mode, url: baseURL! }]);
      await page.setViewportSize({ width: size.width, height: size.height });
      const id = await createNotebook(page, "rust", `Themed overflow check ${"long ".repeat(10)}`);
      await page.goto("/");
      await waitForHome(page);
      expect(await theme(page)).toBe(mode);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: /^Shortcuts/ }).click();
      await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.keyboard.press("Escape");
      await page.goto(`/notebook/${id}`);
      await waitForNotebook(page);
      expect(await theme(page)).toBe(mode);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Shortcuts" }).click();
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });
  }
}
