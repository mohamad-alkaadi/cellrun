import { test, expect } from "./fixtures";
import { docText, editor, expectDoc, focusState, openApp } from "./helpers";

const DUP = "Alt+Shift+ArrowDown";
const DOWN = "Control+Shift+ArrowDown";
const UP = "Control+Shift+ArrowUp";

async function start(page: import("@playwright/test").Page, text: string) {
  await openApp(page, "c");
  await editor(page, 0).fill(text);
  await page.keyboard.press("Control+Home");
}

test.describe("line duplicate and move shortcuts", () => {
  test("Alt+Shift+Down duplicates the line, keeps the caret on the copy and undoes in one step", async ({ page }) => {
    await start(page, "one\ntwo\nthree");
    await page.keyboard.press(DUP);
    await expectDoc(page, 0, "one\none\ntwo\nthree");
    await page.keyboard.press("Control+z");
    await expectDoc(page, 0, "one\ntwo\nthree");
    await page.keyboard.press("Control+y");
    await expectDoc(page, 0, "one\none\ntwo\nthree");
    await page.keyboard.type("!");
    await expectDoc(page, 0, "one\n!one\ntwo\nthree");
  });

  test("Alt+Shift+Down duplicates every selected line and selects the copy", async ({ page }) => {
    await start(page, "a\nb\nc");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press(DUP);
    await expectDoc(page, 0, "a\nb\na\nb\nc");
    await page.keyboard.press(DUP);
    await expectDoc(page, 0, "a\nb\na\nb\na\nb\nc");
  });

  test("Ctrl+Shift+Down / Up move the line, keep the caret on it and stop cleanly at the edges", async ({ page }) => {
    await start(page, "one\ntwo\nthree");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press(DOWN);
    await expectDoc(page, 0, "two\none\nthree");
    await page.keyboard.type("?");
    await expectDoc(page, 0, "two\no?ne\nthree");
    await page.keyboard.press(DOWN);
    await page.keyboard.press(DOWN);
    await expectDoc(page, 0, "two\nthree\no?ne");
    await page.keyboard.press(UP);
    await page.keyboard.press(UP);
    await page.keyboard.press(UP);
    await expectDoc(page, 0, "o?ne\ntwo\nthree");
  });

  test("moving a selection of lines keeps them selected and Ctrl+Z reverts one step", async ({ page }) => {
    await start(page, "a\nb\nc\nd");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press(DOWN);
    await expectDoc(page, 0, "c\na\nb\nd");
    await page.keyboard.press(DOWN);
    await expectDoc(page, 0, "c\nd\na\nb");
    await page.keyboard.press("Control+z");
    await expectDoc(page, 0, "c\na\nb\nd");
  });

  test("does not leave the editor or navigate cells, and works in Markdown textareas", async ({ page }) => {
    await start(page, "x\ny");
    await page.getByRole("button", { name: "+ Markdown" }).click();
    await editor(page, 0).click();
    await page.keyboard.press("Control+Home");
    await page.keyboard.press(DOWN);
    expect(await focusState(page)).toEqual({ index: 0, mode: "edit" });
    await expectDoc(page, 0, "y\nx");
    const area = page.getByLabel("Markdown cell");
    await area.fill("one\ntwo");
    await area.press("Control+Home");
    await area.press(DUP);
    await expect(area).toHaveValue("one\none\ntwo");
    await area.press(DOWN);
    await expect(area).toHaveValue("one\ntwo\none");
    await area.press(UP);
    await expect(area).toHaveValue("one\none\ntwo");
  });

  test("works with Vim bindings on", async ({ page }) => {
    await start(page, "a\nb\nc");
    await page.getByRole("button", { name: "Vim" }).click();
    await editor(page, 0).click();
    await page.keyboard.press("Control+Home");
    await page.keyboard.press(DOWN);
    await expect.poll(() => docText(page, 0)).toBe("b\na\nc");
    await page.keyboard.press(DUP);
    await expect.poll(() => docText(page, 0)).toBe("b\na\na\nc");
  });
});
