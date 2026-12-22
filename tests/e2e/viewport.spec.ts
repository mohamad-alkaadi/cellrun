import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { editor, openApp, outputOf, waitForHome } from "./helpers";

const SIZES = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const size of SIZES) {
  test(`home has no horizontal overflow at ${size.name} (${size.width}x${size.height})`, async ({ page }) => {
    for (let i = 0; i < 10; i++) {
      await page.request.post("/api/projects", { headers: { "x-cellrun-request": "1" }, data: { title: `Overflow check with a very long notebook title ${"long ".repeat(8)}${i}`, language: "typescript" } });
    }
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto("/");
    await waitForHome(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "See more" }).click();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "+ New notebook" }).click();
    await expect(page.getByRole("dialog", { name: "New notebook" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Toolchains/ }).first().click();
    await expect(page.getByRole("dialog", { name: "Install guide" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Shortcuts" }).click();
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Actions for/ }).first().click();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  test(`notebook has no horizontal overflow at ${size.name} (${size.width}x${size.height})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await openApp(page);
    await page.getByLabel("Notebook title").fill("A very long notebook title ".repeat(4));
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByLabel("Language").selectOption("javascript");
    await editor(page, 0).fill(`console.log("${"long-output-".repeat(30)}");`);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(outputOf(page, 0)).toBeVisible();
    await page.getByRole("button", { name: "View generated source" }).click();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: "Shortcuts" }).click();
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /^Toolchains|^Setup/ }).click();
    await expect(page.getByRole("dialog", { name: "Install guide" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}
