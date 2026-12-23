import { test, expect } from "./fixtures";
import { cells, openApp, sources } from "./helpers";

test.describe("insert strip between cells", () => {
  test("hovering above a cell reveals + Code / + Markdown that insert in place", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "+ Code", exact: true }).click();
    await expect(cells(page)).toHaveCount(2);
    await cells(page).nth(0).locator(".cm-content").fill("first");
    await cells(page).nth(1).locator(".cm-content").fill("second");

    const gap = page.getByTestId("cell-gap").nth(1);
    const insert = page.getByRole("button", { name: "Insert code before cell 2" });
    await gap.hover();
    await insert.click();
    await expect(cells(page)).toHaveCount(3);
    expect(await sources(page)).toEqual(["first", "", "second"]);

    await page.getByTestId("cell-gap").nth(0).hover();
    await page.getByRole("button", { name: "Insert Markdown before cell 1" }).click();
    await expect(cells(page)).toHaveCount(4);
    await expect(cells(page).nth(0).getByText("markdown", { exact: true })).toBeVisible();
  });

  test("the strip is hidden until hovered", async ({ page }) => {
    await openApp(page);
    const buttons = page.getByTestId("cell-gap").first().locator("div").first();
    await page.mouse.move(0, 0);
    await expect(buttons).toHaveCSS("opacity", "0");
    await page.getByTestId("cell-gap").first().hover();
    await expect(buttons).toHaveCSS("opacity", "1");
  });
});
