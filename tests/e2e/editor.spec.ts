import { test, expect } from "./fixtures";
import { cells, chord, docText, editor, expectDoc, focusState, openApp, selectLanguage, waitForNotebook } from "./helpers";

const popup = (page: import("@playwright/test").Page) => page.locator(".cm-tooltip-autocomplete");
/** CodeMirror ignores Enter/Tab for `interactionDelay` (75 ms) after the popup opens, so wait it out before accepting. */
async function popupAcceptable(page: import("@playwright/test").Page, label: string): Promise<void> {
  await expect(popup(page)).toContainText(label);
  await expect(popup(page).locator("li[aria-selected]")).toBeVisible();
  await page.waitForTimeout(150);
}
const vimPill = (page: import("@playwright/test").Page) => page.getByRole("status", { name: "Vim mode" });

test.describe("CodeMirror editor", () => {
  test("typing prn in a C cell suggests printf", async ({ page }) => {
    await openApp(page, "c");
    await editor(page, 0).click();
    await page.keyboard.type("prn");
    await popupAcceptable(page, "printf");
    await page.keyboard.press("Enter");
    await expectDoc(page, 0, "printf");
  });

  test("a symbol defined in cell 1 is suggested while typing in cell 2", async ({ page }) => {
    await openApp(page, "c");
    await editor(page, 0).click();
    await page.keyboard.type("int myHelperValue = 3;");
    await page.getByRole("button", { name: "+ Code" }).click();
    await editor(page, 1).click();
    await page.keyboard.type("myHel");
    await popupAcceptable(page, "myHelperValue");
    await page.keyboard.press("Tab");
    await expectDoc(page, 1, "myHelperValue");
  });

  test("imports unlock their symbols", async ({ page }) => {
    await openApp(page, "go");
    await editor(page, 0).click();
    await page.keyboard.type('import "fmt"');
    await page.getByRole("button", { name: "+ Code" }).click();
    await editor(page, 1).click();
    await page.keyboard.type("Printl");
    await expect(popup(page)).toContainText("Println");
  });

  test("words in comments and strings do not pollute suggestions", async ({ page }) => {
    await openApp(page, "javascript");
    await editor(page, 0).click();
    await page.keyboard.type("// const ghostValue = 1;");
    await page.keyboard.press("Enter");
    await page.keyboard.type("ghostV");
    await page.keyboard.press("Control+Space");
    await expect(popup(page)).toHaveCount(0);
  });

  test("Ctrl+M L toggles line numbers on and off", async ({ page }) => {
    await openApp(page, "c");
    const gutter = cells(page).first().locator(".cm-lineNumbers");
    await expect(gutter).toHaveCount(0);
    await editor(page, 0).click();
    await chord(page, "l");
    await expect(gutter).toHaveCount(1);
    await chord(page, "l");
    await expect(gutter).toHaveCount(0);
    await expect.poll(() => docText(page, 0)).toBe("");
  });

  test("highlights syntax in every language", async ({ page }) => {
    await openApp(page, "c");
    for (const lang of ["c", "cpp", "go", "rust", "csharp", "java", "javascript", "typescript"]) {
      await selectLanguage(page, lang);
      await editor(page, 0).click();
      await page.keyboard.press("Control+a");
      await page.keyboard.type("int x = 1; // note");
      await expect(cells(page).first().locator(".cm-line span[class]").first()).toBeVisible();
      await page.keyboard.press("Control+a");
      await page.keyboard.press("Delete");
    }
  });
});

test.describe("Vim mode", () => {
  test("Esc steps Insert → Normal → Cell Command, and Ctrl+M chords still fire", async ({ page }) => {
    await openApp(page, "javascript");
    await expect(vimPill(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Vim" }).click();
    await editor(page, 0).click();
    await expect(vimPill(page)).toHaveText("NORMAL");
    await page.keyboard.press("i");
    await expect(vimPill(page)).toHaveText("INSERT");
    await page.keyboard.type("hello");
    await expectDoc(page, 0, "hello");
    await page.keyboard.press("Escape");
    await expect(vimPill(page)).toHaveText("NORMAL");
    await expect.poll(() => focusState(page)).toEqual({ index: 0, mode: "edit" });
    await page.keyboard.press("Escape");
    await expect.poll(() => focusState(page)).toEqual({ index: 0, mode: "command" });
    await page.keyboard.press("Enter");
    await expect.poll(() => focusState(page)).toEqual({ index: 0, mode: "edit" });
    await chord(page, "b");
    await expect(cells(page)).toHaveCount(2);
    await expectDoc(page, 0, "hello");
    await expectDoc(page, 1, "");
  });

  test("Ctrl+/ comments in Vim and the preference survives a reload without errors", async ({ page }) => {
    const id = await openApp(page, "javascript");
    await page.getByRole("button", { name: "Vim" }).click();
    await page.getByRole("button", { name: "Line #" }).click();
    await editor(page, 0).click();
    await page.keyboard.press("i");
    await page.keyboard.type("x");
    await page.keyboard.press("Control+/");
    await expectDoc(page, 0, "// x");
    await page.reload();
    await waitForNotebook(page);
    await expect(page.getByRole("button", { name: "Vim" })).toHaveAttribute("aria-pressed", "true");
    await expect(vimPill(page)).toHaveText("NORMAL");
    await expect(cells(page).first().locator(".cm-lineNumbers")).toHaveCount(1);
    expect(id).toMatch(/^nb-/);
  });
});
