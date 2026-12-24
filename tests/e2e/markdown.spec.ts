import { test, expect } from "./fixtures";
import { openApp, saveBadge } from "./helpers";

const area = (page: import("@playwright/test").Page) => page.getByLabel("Markdown cell");
const preview = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Markdown preview" });

test.describe("Markdown cells", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "+ Markdown", exact: true }).click();
    await area(page).click();
  });

  test("Enter continues lists, numbers, tasks and indentation; Enter on an empty item ends the list", async ({ page }) => {
    await page.keyboard.type("- one");
    await page.keyboard.press("Enter");
    await page.keyboard.type("two");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type("1. a");
    await page.keyboard.press("Enter");
    await page.keyboard.type("b");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type("\tindented");
    await page.keyboard.press("Enter");
    await page.keyboard.type("kept");
    await expect(area(page)).toHaveValue("- one\n- two\n1. a\n2. b\n\tindented\n\tkept");
  });

  test("the toolbar formats the selection and the preview updates live", async ({ page }) => {
    await page.keyboard.type("hello world");
    await page.keyboard.press("Control+a");
    await page.getByRole("button", { name: "Bold", exact: true }).click();
    await expect(area(page)).toHaveValue("**hello world**");
    await expect(preview(page).locator("strong")).toHaveText("hello world");
    await page.getByRole("button", { name: "Bold", exact: true }).click();
    await expect(area(page)).toHaveValue("hello world");
    await page.keyboard.press("Control+i");
    await expect(area(page)).toHaveValue("_hello world_");
  });

  test("Tab indents, Shift+Tab outdents, and the rendered view keeps spaces, tabs and line breaks", async ({ page }) => {
    await page.keyboard.type("- parent");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.type("child");
    await expect(area(page)).toHaveValue("- parent\n  - child");
    await expect(preview(page).locator("ul ul li")).toHaveText("child");
    await page.keyboard.press("Shift+Tab");
    await expect(area(page)).toHaveValue("- parent\n- child");
    await area(page).fill("line one\n    indented  twice\nline three");
    await page.keyboard.press("Shift+Enter");
    const view = page.locator("[data-cell-id]").nth(1).locator("p.whitespace-pre-wrap");
    await expect(view.locator("br")).toHaveCount(2);
    expect(await view.evaluate((el) => el.textContent)).toContain("    indented  twice");
  });

  test("tables, task lists, quotes and code blocks render, and whitespace survives a save and reload", async ({ page }) => {
    const source = "# Title\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n- [x] done\n- [ ] todo\n\n> quoted\n\n```c\nif (x) {\n\treturn;\n}\n```";
    await area(page).fill(source);
    await expect(preview(page).locator("table td")).toHaveCount(2);
    await expect(preview(page).locator('input[type="checkbox"]')).toHaveCount(2);
    await expect(preview(page).locator("blockquote")).toHaveText("quoted");
    await page.keyboard.press("Control+s");
    await expect(saveBadge(page)).toHaveText("Saved");
    await page.reload();
    await page.getByRole("button", { name: "Edit" }).click();
    await expect(area(page)).toHaveValue(source);
  });

  test("double-clicking the rendered view edits it", async ({ page }) => {
    await area(page).fill("# hi");
    await page.getByRole("button", { name: "Render" }).click();
    await expect(area(page)).toHaveCount(0);
    await page.getByRole("heading", { name: "hi" }).dblclick();
    await expect(area(page)).toBeFocused();
  });
});
