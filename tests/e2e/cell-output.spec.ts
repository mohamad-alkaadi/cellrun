import { test, expect } from "./fixtures";
import { cells, fillCells, openApp, outputOf } from "./helpers";

const REPRO = [
  'char *var = "hello%s hi%d"; printf("%s", var);',
  "unsigned long ft_strlen(const char *s) { unsigned long n = 0; while (s[n]) n++; return n; }",
  'printf("%lu", ft_strlen(var));',
];
const stdout = (page: import("@playwright/test").Page, i: number) => outputOf(page, i).getByLabel("stdout");
const run = (page: import("@playwright/test").Page, i: number) => cells(page).nth(i).getByRole("button", { name: "Run", exact: true }).click();

test.describe("multi-cell output attribution (C)", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page, "c");
    await fillCells(page, REPRO);
  });

  test("each Run shows only that cell's own stdout", async ({ page }) => {
    await run(page, 0);
    await expect(stdout(page, 0)).toHaveText("hello%s hi%d");
    await run(page, 1);
    await expect(outputOf(page, 1)).toContainText("exit code 0");
    await expect(outputOf(page, 1)).toContainText("No output (compiled OK)");
    await expect(stdout(page, 1)).toHaveCount(0);
    await run(page, 2);
    await expect(stdout(page, 2)).toHaveText("12");
    await expect(stdout(page, 0)).toHaveText("hello%s hi%d");
  });

  test("Run all routes one run into three separate boxes, never repeating output", async ({ page }) => {
    await page.getByRole("button", { name: "Run All" }).click();
    await expect(stdout(page, 2)).toHaveText("12");
    await expect(stdout(page, 0)).toHaveText("hello%s hi%d");
    await expect(stdout(page, 1)).toHaveCount(0);
    await expect(outputOf(page, 1)).toContainText("No output (compiled OK)");
    for (const i of [0, 1, 2]) await expect(outputOf(page, i)).toContainText("exit code 0");
  });

  test("the generated source panel never shows markers", async ({ page }) => {
    await page.getByRole("button", { name: "View generated source" }).click();
    await run(page, 2);
    await expect(page.getByLabel("generated source").first()).toContainText("ft_strlen");
    expect(await page.getByLabel("generated source").first().textContent()).not.toContain("@@cr-");
  });

  test("an early exit in cell 1 is explained on later cells", async ({ page }) => {
    await editorFill(page, 0, '#include <stdio.h>\n#include <stdlib.h>\nprintf("before"); fprintf(stderr, "oops"); exit(3);\nchar *var = "x";');
    await run(page, 2);
    await expect(outputOf(page, 2)).toContainText("Not run: execution stopped in cell 1 (exit code 3).");
    await expect(outputOf(page, 2)).toContainText("exit code 3");
    await expect(page.getByTestId("cell").nth(2).getByLabel("stderr")).toHaveText("oops");
    await expect(stdout(page, 2)).toHaveCount(0);
    await page.getByRole("button", { name: "Run All" }).click();
    await expect(stdout(page, 0)).toHaveText("before");
    await expect(outputOf(page, 1)).toContainText("Not run: execution stopped in cell 1");
  });
});

async function editorFill(page: import("@playwright/test").Page, index: number, text: string): Promise<void> {
  await cells(page).nth(index).locator(".cm-content").fill(text);
}
