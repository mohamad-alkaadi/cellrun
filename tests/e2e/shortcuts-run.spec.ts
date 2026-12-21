import { test, expect } from "./fixtures";
import { cells, editor, fillCells, focusState, openApp, outputOf, selectLanguage } from "./helpers";

async function setup(page: import("@playwright/test").Page, count: number): Promise<void> {
  await openApp(page);
  await selectLanguage(page, "javascript");
  await fillCells(page, Array.from({ length: count }, (_, i) => `console.log("cell-${i + 1}");`));
}

const hasOutput = async (page: import("@playwright/test").Page, indexes: number[], total: number) => {
  for (let i = 0; i < total; i++) {
    const expectation = expect(outputOf(page, i));
    await (indexes.includes(i) ? expectation.toBeVisible() : expectation.toHaveCount(0));
  }
};

test.describe("run shortcuts", () => {
  test("Shift+Enter runs, moves to next cell, and appends a cell on the last one", async ({ page }) => {
    await setup(page, 2);
    await editor(page, 0).focus();
    await page.keyboard.press("Shift+Enter");
    await expect(outputOf(page, 0)).toContainText("exit code 0");
    await expect.poll(() => focusState(page)).toEqual({ index: 1, mode: "edit" });

    await page.keyboard.press("Shift+Enter");
    await expect(outputOf(page, 1)).toContainText("exit code 0");
    await expect(cells(page)).toHaveCount(3);
    await expect.poll(() => focusState(page)).toEqual({ index: 2, mode: "edit" });
    await expect(editor(page, 2)).toHaveValue("");
  });

  test("Shift+Enter works on the very first cell right after page load", async ({ page }) => {
    await openApp(page);
    await selectLanguage(page, "javascript");
    await editor(page, 0).fill('console.log("first");');
    await editor(page, 0).focus();
    await page.keyboard.press("Shift+Enter");
    await expect(outputOf(page, 0).getByLabel("stdout")).toHaveText("first");
    await expect(cells(page)).toHaveCount(2);
  });

  test("Ctrl+Enter runs in place without moving or adding cells", async ({ page }) => {
    await setup(page, 2);
    await editor(page, 0).focus();
    await page.keyboard.press("Control+Enter");
    await expect(outputOf(page, 0)).toContainText("exit code 0");
    await expect(cells(page)).toHaveCount(2);
    expect(await focusState(page)).toEqual({ index: 0, mode: "edit" });
    await expect(outputOf(page, 1)).toHaveCount(0);
  });

  test("Alt+Enter runs the original cell and inserts a new cell strictly after it", async ({ page }) => {
    await setup(page, 3);
    await editor(page, 0).focus();
    await page.keyboard.press("Alt+Enter");
    await expect(cells(page)).toHaveCount(4);
    await expect(outputOf(page, 0).getByLabel("stdout")).toHaveText("cell-1");
    await expect(editor(page, 1)).toHaveValue("");
    await expect(editor(page, 2)).toHaveValue('console.log("cell-2");');
    await expect(editor(page, 3)).toHaveValue('console.log("cell-3");');
    await expect.poll(() => focusState(page)).toEqual({ index: 1, mode: "edit" });
    await hasOutput(page, [0], 4);
  });

  test("Ctrl+F9 runs all cells", async ({ page }) => {
    await setup(page, 3);
    await editor(page, 1).focus();
    await page.keyboard.press("Control+F9");
    await expect(outputOf(page, 2)).toBeVisible();
    await hasOutput(page, [0, 1, 2], 3);
  });

  test("Ctrl+F8 runs only the cells before the focused one", async ({ page }) => {
    await setup(page, 3);
    await editor(page, 2).focus();
    await page.keyboard.press("Control+F8");
    await expect(outputOf(page, 1)).toBeVisible();
    await hasOutput(page, [0, 1], 3);
  });

  test("Ctrl+F10 runs the focused cell and the ones after it", async ({ page }) => {
    await setup(page, 3);
    await editor(page, 1).focus();
    await page.keyboard.press("Control+F10");
    await expect(outputOf(page, 2)).toBeVisible();
    await hasOutput(page, [1, 2], 3);
  });
});
