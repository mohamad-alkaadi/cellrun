import { test, expect } from "./fixtures";
import { cells, chord, editor, fillCells, focusState, openApp, outputOf, selectLanguage, sources, expectDoc } from "./helpers";

const indicator = (page: import("@playwright/test").Page) => page.getByRole("status").filter({ hasText: "Ctrl+M…" });

async function setup(page: import("@playwright/test").Page, texts: string[]): Promise<void> {
  await openApp(page);
  await selectLanguage(page, "javascript");
  await fillCells(page, texts);
}

test.describe("Ctrl+M chords", () => {
  test("A inserts above and B inserts below, focusing the new editor", async ({ page }) => {
    await setup(page, ["one", "two"]);
    await editor(page, 1).focus();
    await chord(page, "a");
    await expect(cells(page)).toHaveCount(3);
    expect(await sources(page)).toEqual(["one", "", "two"]);
    await expect.poll(() => focusState(page)).toEqual({ index: 1, mode: "edit" });

    await chord(page, "b");
    expect(await sources(page)).toEqual(["one", "", "", "two"]);
    await expect.poll(() => focusState(page)).toEqual({ index: 2, mode: "edit" });
  });

  test("D deletes and Z restores the cell at its previous index", async ({ page }) => {
    await setup(page, ["one", "two", "three"]);
    await editor(page, 1).focus();
    await chord(page, "d");
    await expect(cells(page)).toHaveCount(2);
    expect(await sources(page)).toEqual(["one", "three"]);
    await chord(page, "z");
    await expect(cells(page)).toHaveCount(3);
    expect(await sources(page)).toEqual(["one", "two", "three"]);
  });

  test("M converts to Markdown and Y back to code", async ({ page }) => {
    await setup(page, ["# Title"]);
    await editor(page, 0).focus();
    await chord(page, "m");
    await expect(cells(page).first().locator("p").first()).toHaveText("markdown");
    await expect(cells(page).first().getByRole("heading", { name: "Title" })).toBeVisible();
    await chord(page, "y");
    await expect(cells(page).first().locator("p").first()).toHaveText("code");
    await expectDoc(page, 0, "# Title");
  });

  test("K moves the cell up and J moves it down", async ({ page }) => {
    await setup(page, ["one", "two", "three"]);
    await editor(page, 1).focus();
    await chord(page, "k");
    await expect.poll(() => sources(page)).toEqual(["two", "one", "three"]);
    await chord(page, "j");
    await expect.poll(() => sources(page)).toEqual(["one", "two", "three"]);
    await chord(page, "j");
    await expect.poll(() => sources(page)).toEqual(["one", "three", "two"]);
  });

  test("O toggles output visibility", async ({ page }) => {
    await setup(page, ['console.log("hi")']);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+Enter");
    await expect(outputOf(page, 0)).toBeVisible();
    await chord(page, "o");
    await expect(outputOf(page, 0)).toHaveCount(0);
    await expect(cells(page).first()).toContainText("Output hidden");
    await chord(page, "o");
    await expect(outputOf(page, 0)).toBeVisible();
  });

  test("H opens and closes the cheatsheet; Esc closes it without breaking command mode", async ({ page }) => {
    await setup(page, ["one", "two"]);
    const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await editor(page, 0).focus();
    await chord(page, "h");
    await expect(dialog).toBeVisible();
    await chord(page, "h");
    await expect(dialog).toBeHidden();

    await chord(page, "h");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect.poll(() => focusState(page)).toEqual({ index: 0, mode: "edit" });

    await page.keyboard.press("Escape");
    expect(await focusState(page)).toEqual({ index: 0, mode: "command" });
    await page.keyboard.press("j");
    await expect.poll(() => focusState(page)).toEqual({ index: 1, mode: "command" });
  });

  test("the Ctrl+M… indicator fades out and reappears on a second press", async ({ page }) => {
    await setup(page, ["one"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+m");
    await expect(indicator(page)).toBeVisible();
    await expect(indicator(page)).toBeHidden({ timeout: 4000 });
    await page.keyboard.press("Control+m");
    await expect(indicator(page)).toBeVisible();
  });

  test("an expired chord (> 1.5 s) does not fire", async ({ page }) => {
    await setup(page, ["one", "two"]);
    await editor(page, 0).focus();
    await page.keyboard.press("End"); // programmatic focus leaves the caret position unspecified
    await page.keyboard.press("Control+m");
    await page.waitForTimeout(1700);
    await page.keyboard.press("d");
    await expect(cells(page)).toHaveCount(2);
    await expectDoc(page, 0, "oned");
  });
});
