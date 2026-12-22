import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import { editor, openApp, waitForNotebook } from "./helpers";

const toolbar = (page: Page, name: string) => page.getByRole("group", { name: "Editor preferences" }).getByRole("button", { name, exact: true });
const themeToggle = (page: Page) => page.getByRole("button", { name: /^Switch to (light|dark) mode$/ });
const text = (page: Page) => editor(page, 0).evaluate((el) => (el as HTMLElement).innerText.replace(/​/g, ""));
const bg = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).backgroundColor);

async function fill(page: Page, doc: string) {
  await editor(page, 0).click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(doc);
}

test.describe("selection visibility", () => {
  for (const mode of ["dark", "light"] as const) {
    test(`${mode}: mouse drag and Shift+Arrow selections are drawn and distinct`, async ({ page }) => {
      await openApp(page, "c");
      if (mode === "light") await themeToggle(page).click();
      await fill(page, "hello world");
      await page.keyboard.press("Home");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      const sel = page.locator(".cm-selectionBackground").first();
      await expect(sel).toBeVisible();
      const box = (await sel.boundingBox())!;
      expect(box.width).toBeGreaterThan(2);
      const [s, editorBg, line] = [await bg(page, ".cm-selectionBackground"), await bg(page, ".cm-editor"), await bg(page, ".cm-activeLine")];
      expect(s).not.toBe(editorBg);
      expect(s).not.toBe(line);
      const lb = (await page.locator(".cm-line").first().boundingBox())!;
      await page.mouse.click(lb.x + 4, lb.y + 4);
      await page.mouse.move(lb.x + 6, lb.y + 8);
      await page.mouse.down();
      await page.mouse.move(lb.x + 60, lb.y + 8, { steps: 5 });
      await page.mouse.up();
      expect((await page.locator(".cm-selectionBackground").first().boundingBox())!.width).toBeGreaterThan(10);
    });
  }

  test("screenshots: two cells, selection, toolbar in both themes; no overflow", async ({ page }) => {
    await openApp(page, "c");
    await page.setViewportSize({ width: 1280, height: 800 });
    await fill(page, "int x = 1;");
    await page.getByRole("button", { name: "+ Code" }).click();
    await editor(page, 0).click();
    await page.keyboard.press("Control+a");
    for (const mode of ["dark", "light"]) {
      await page.screenshot({ path: `test-results/notebook-${mode}.png` });
      await themeToggle(page).click();
    }
    for (const size of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test.describe("surround selection", () => {
  const pairs: [string, string][] = [["(", ")"], ["{", "}"], ["[", "]"], ['"', '"'], ["'", "'"], ["`", "`"]];
  for (const autoClose of [true, false]) {
    test(`wraps and Ctrl+Z restores (auto-close ${autoClose ? "ON" : "OFF"})`, async ({ page }) => {
      await openApp(page, "c");
      if (!autoClose) await toolbar(page, "Braces").click();
      for (const [open, close] of pairs) {
        await fill(page, "foo");
        await page.keyboard.press("Control+a");
        await page.keyboard.press(open);
        expect(await text(page)).toBe(`${open}foo${close}`);
        await page.keyboard.press("Control+z");
        expect(await text(page)).toBe("foo");
      }
    });
  }
});

test.describe("preference toggles persist via cookie", () => {
  test("Braces: pair at an empty caret only when ON", async ({ page }) => {
    await openApp(page, "c");
    await fill(page, "");
    await page.keyboard.press("(");
    expect(await text(page)).toBe("()");
    await toolbar(page, "Braces").click();
    await fill(page, "");
    await page.keyboard.press("(");
    expect(await text(page)).toBe("(");
    await page.reload();
    await waitForNotebook(page);
    await expect(toolbar(page, "Braces")).toHaveAttribute("aria-pressed", "false");
    await fill(page, "");
    await page.keyboard.press("(");
    expect(await text(page)).toBe("(");
  });

  test("Suggest: popup opens on typing only when ON", async ({ page }) => {
    await openApp(page, "c");
    await fill(page, "");
    await page.keyboard.type("prn");
    await expect(page.locator(".cm-tooltip-autocomplete")).toContainText("printf");
    await toolbar(page, "Suggest").click();
    await fill(page, "");
    await page.keyboard.type("prn");
    await page.waitForTimeout(600);
    await expect(page.locator(".cm-tooltip-autocomplete")).toHaveCount(0);
    await page.reload();
    await waitForNotebook(page);
    await expect(toolbar(page, "Suggest")).toHaveAttribute("aria-pressed", "false");
    await fill(page, "");
    await page.keyboard.type("prn");
    await page.waitForTimeout(600);
    await expect(page.locator(".cm-tooltip-autocomplete")).toHaveCount(0);
    await page.keyboard.press("Control+Space");
    await expect(page.locator(".cm-tooltip-autocomplete")).toContainText("printf");
  });
});
