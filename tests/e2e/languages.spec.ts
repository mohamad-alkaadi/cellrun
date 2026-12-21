import os from "node:os";
import { test, expect } from "./fixtures";
import { LANGUAGE_CASES } from "./languages.data";
import { cells, editor, fillCells, openApp, outputOf, selectLanguage } from "./helpers";

const GENERIC_LEAKS = /\/tmp\/|\/var\/folders|\/home\/|\/Users\/|\.cache|\.nuget|\.dotnet|\/snap\/|\/usr\/lib\/jvm|\/opt\/|cellrun-|node_modules/i;

function leakChecks(text: string): void {
  expect(text).not.toMatch(GENERIC_LEAKS);
  for (const dir of [os.homedir(), os.tmpdir(), process.cwd(), os.userInfo().username]) {
    if (dir && dir !== "/" && dir.length > 3) expect(text).not.toContain(dir);
  }
}

async function runCell(page: import("@playwright/test").Page, index: number): Promise<void> {
  await cells(page).nth(index).getByRole("button", { name: "Run", exact: true }).click();
  await expect(outputOf(page, index).or(page.getByRole("alert"))).toBeVisible({ timeout: 90_000 });
}

for (const lang of LANGUAGE_CASES) {
  test.describe(`language: ${lang.label}`, () => {
    test("multi-cell program runs with exact stdout, exit 0, timing and generated source", async ({ page }) => {
      await openApp(page);
      await selectLanguage(page, lang.id);
      await fillCells(page, [lang.helper, lang.call]);
      await runCell(page, 1);

      const out = outputOf(page, 1);
      await expect(out).toContainText(/exit code 0 · \d+ ms/);
            expect(await out.getByLabel("stdout").evaluate((el) => el.textContent)).toBe("49\n");

      await page.getByRole("button", { name: "View generated source" }).click();
      const source = out.getByLabel("generated source");
      await expect(source).toBeVisible();
      await expect(source).toContainText(lang.wrapper);
      await expect(source).toContainText(/[Ss]quare/);
      await page.getByRole("button", { name: "Hide generated source" }).click();
      await expect(source).toBeHidden();
    });

    test("a deliberate error is shown cleanly without leaked paths", async ({ page }) => {
      await openApp(page);
      await selectLanguage(page, lang.id);
      await fillCells(page, [lang.helper, lang.broken]);
      await runCell(page, 1);

      const out = outputOf(page, 1);
      await expect(out).toContainText(/exit code [1-9]\d* · \d+ ms/);
      const stderr = out.getByLabel("stderr");
      await expect(stderr).toContainText(lang.errorText);
      leakChecks((await out.textContent()) ?? "");
      await page.getByRole("button", { name: "View generated source" }).click();
      leakChecks((await out.textContent()) ?? "");
      await expect(editor(page, 1)).toHaveValue(lang.broken);
    });
  });
}
