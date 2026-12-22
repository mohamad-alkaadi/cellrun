import { readFile } from "node:fs/promises";
import { test, expect } from "./fixtures";
import { cells, editor, fillCells, focusState, openApp, saveBadge, selectLanguage, sources, waitForNotebook } from "./helpers";

async function setup(page: import("@playwright/test").Page, texts: string[]): Promise<void> {
  await openApp(page);
  await selectLanguage(page, "javascript");
  await fillCells(page, texts);
}

test.describe("modes and navigation", () => {
  test("Esc leaves the editor, Enter re-enters it", async ({ page }) => {
    await setup(page, ["one", "two"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Escape");
    expect(await focusState(page)).toEqual({ index: 0, mode: "command" });
    await page.keyboard.press("Enter");
    await expect.poll(() => focusState(page)).toEqual({ index: 0, mode: "edit" });
  });

  test("ArrowUp/ArrowDown and j/k move between cells in command mode", async ({ page }) => {
    await setup(page, ["one", "two", "three"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Escape");
    await page.keyboard.press("ArrowDown");
    expect(await focusState(page)).toEqual({ index: 1, mode: "command" });
    await page.keyboard.press("j");
    expect(await focusState(page)).toEqual({ index: 2, mode: "command" });
    await page.keyboard.press("ArrowUp");
    expect(await focusState(page)).toEqual({ index: 1, mode: "command" });
    await page.keyboard.press("k");
    expect(await focusState(page)).toEqual({ index: 0, mode: "command" });
  });

  test("Enter on a rendered Markdown cell opens its editor", async ({ page }) => {
    await setup(page, ["# Title"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+m");
    await page.keyboard.press("m");
    await expect(cells(page).first().getByRole("heading", { name: "Title" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(cells(page).first().locator("textarea")).toBeFocused();
    expect(await sources(page)).toEqual(["# Title"]);
  });
});

test.describe("editor and file shortcuts", () => {
  test("Tab and Shift+Tab with a single caret", async ({ page }) => {
    await setup(page, ["x"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Tab");
    await expect(editor(page, 0)).toHaveValue("x  ");
    await expect(editor(page, 0)).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("Tab");
    await expect(editor(page, 0)).toHaveValue("  x  ");
    await page.keyboard.press("Shift+Tab");
    await expect(editor(page, 0)).toHaveValue("x  ");
  });

  test("Tab and Shift+Tab with a multi-line selection", async ({ page }) => {
    await setup(page, ["a\nb\nc"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Tab");
    await expect(editor(page, 0)).toHaveValue("  a\n  b\n  c");
    await page.keyboard.press("Shift+Tab");
    await expect(editor(page, 0)).toHaveValue("a\nb\nc");
  });

  test("Ctrl+/ toggles // on one line and on a selection", async ({ page }) => {
    await setup(page, ["a\nb\nc"]);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+/");
    await expect(editor(page, 0)).toHaveValue("a\nb\n// c");
    await page.keyboard.press("Control+/");
    await expect(editor(page, 0)).toHaveValue("a\nb\nc");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+/");
    await expect(editor(page, 0)).toHaveValue("// a\n// b\n// c");
    await page.keyboard.press("Control+/");
    await expect(editor(page, 0)).toHaveValue("a\nb\nc");
  });

  test("Ctrl+S saves to disk without a download and survives a reload", async ({ page }) => {
    await setup(page, ["first cell", "second cell"]);
    await selectLanguage(page, "go");
    const downloads: string[] = [];
    page.on("download", (d) => downloads.push(d.suggestedFilename()));
    await editor(page, 0).focus();
    await page.keyboard.press("Control+s");
    await expect(saveBadge(page)).toHaveText("Saved");
    expect(downloads).toEqual([]);

    await page.reload();
    await waitForNotebook(page);
    await expect(cells(page)).toHaveCount(2);
    expect(await sources(page)).toEqual(["first cell", "second cell"]);
    await expect(page.getByLabel("Language")).toHaveValue("go");
  });

  test("Export .json downloads a clean notebook that Import .json restores", async ({ page }) => {
    await setup(page, ["first cell", "second cell"]);
    await selectLanguage(page, "go");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export .json" }).click()]);
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    const file = test.info().outputPath("exported-notebook.json");
    await download.saveAs(file);
    const saved = JSON.parse(await readFile(file, "utf8"));
    expect(Object.keys(saved).sort()).toEqual(["cells", "language", "version"]);
    expect(saved.language).toBe("go");
    expect(saved.cells.map((c: { source: string }) => c.source)).toEqual(["first cell", "second cell"]);

    await openApp(page);
    await expect(cells(page)).toHaveCount(1);
    await page.getByLabel("Import .json").setInputFiles(file);
    await expect(cells(page)).toHaveCount(2);
    expect(await sources(page)).toEqual(["first cell", "second cell"]);
    await expect(page.getByLabel("Language")).toHaveValue("go");
    await expect(saveBadge(page)).not.toHaveText("Saving…");
  });
});
