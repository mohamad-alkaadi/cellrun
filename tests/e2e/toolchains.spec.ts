import { writeFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { cells, editor, openApp, outputOf, trackExecute } from "./helpers";

const ALL = ["c", "cpp", "go", "rust", "csharp", "java", "javascript", "typescript"];
const dialog = (page: Page) => page.getByRole("dialog", { name: "Install guide" });

/** Makes GET /api/toolchains report the given languages as missing (everything else stays real). */
async function mockMissing(page: Page, missing: string[]): Promise<void> {
  await page.route("**/api/toolchains*", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    body.languages = body.languages.map((l: { language: string }) =>
      missing.includes(l.language) ? { language: l.language, available: false, missingTools: [l.language === "rust" ? "rustc" : "javac"] } : l,
    );
    await route.fulfill({ response, json: body });
  });
}

async function recheck(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^Toolchains|^Setup/ }).click();
  await dialog(page).getByRole("button", { name: "Re-check toolchains" }).click();
  await expect(dialog(page).getByRole("button", { name: "Re-check toolchains" })).not.toHaveAttribute("aria-disabled", "true");
}

test.describe("toolchains (real server)", () => {
  test("API reports every language and the modal shows installed versions", async ({ page, request }) => {
    const res = await request.get("/api/toolchains", { headers: { "x-cellrun-request": "1" } });
    expect(res.ok()).toBe(true);
    const { languages } = await res.json();
    expect(languages.map((l: { language: string }) => l.language).sort()).toEqual([...ALL].sort());

    await openApp(page);
    await page.getByRole("button", { name: "Toolchains" }).click();
    await expect(dialog(page)).toBeVisible();
    for (const l of languages as { language: string; available: boolean; versionLabel?: string }[]) {
      const card = page.getByTestId(`guide-${l.language}`);
      if (l.available) await expect(card).toContainText(`Installed ${l.versionLabel}`);
      else await expect(card).toContainText("Missing:");
    }
  });

  test("OS tabs switch, Re-check works, Esc closes without firing notebook shortcuts", async ({ page }) => {
    const executes = trackExecute(page);
    await openApp(page);
    await editor(page, 0).fill('console.log("x")');
    await page.getByRole("button", { name: /^Toolchains|^Setup/ }).click();
    for (const os of ["Linux", "macOS", "Windows"]) {
      await dialog(page).getByRole("tab", { name: os }).click();
      await expect(dialog(page).getByRole("tab", { name: os })).toHaveAttribute("aria-selected", "true");
    }
    const refresh = page.waitForResponse((r) => r.url().includes("/api/toolchains?refresh=1"));
    await dialog(page).getByRole("button", { name: "Re-check toolchains" }).click();
    expect((await refresh).ok()).toBe(true);

    await page.keyboard.press("Control+Enter");
    await page.keyboard.press("Control+F9");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    expect(executes).toEqual([]);
    await expect(cells(page)).toHaveCount(1);
    await expect(page.getByRole("status").filter({ hasText: "Ctrl+M" })).toHaveCount(0);
  });
});

test.describe("toolchains (mocked missing languages)", () => {
  test("missing languages are disabled, badged, and the guide offers install commands with Copy", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await mockMissing(page, ["rust", "java"]);
    await openApp(page);
    await recheck(page);

    await expect(dialog(page).getByRole("heading", { name: "Toolchains (2 missing)" })).toBeVisible();
    const rust = page.getByTestId("guide-rust");
    await expect(rust).toContainText("Missing: rustc");
    const commands = rust.getByLabel("Rust commands", { exact: true });
    const linux = await commands.textContent();
    await dialog(page).getByRole("tab", { name: "Windows" }).click();
    expect(await commands.textContent()).not.toBe(linux);
    await dialog(page).getByRole("tab", { name: "Linux" }).click();

    await rust.getByRole("button", { name: "Copy Rust commands" }).click();
    await expect(rust.getByText("Copied")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(linux);

    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Setup (2 missing)" })).toBeVisible();
    await expect(page.getByRole("option", { name: "Rust (not installed)" })).toBeDisabled();
    await expect(page.getByRole("option", { name: "Java (not installed)" })).toBeDisabled();
    await expect(page.getByRole("option", { name: "Go", exact: true })).toBeEnabled();
  });

  test("a notebook in a missing language disables Run, shows the banner, and Shift+Enter errors without calling /api/execute", async ({ page }) => {
    const executes = trackExecute(page);
    await mockMissing(page, ["rust"]);
    await openApp(page);
    await recheck(page);
    await page.keyboard.press("Escape");

    const file = test.info().outputPath("rust.json");
    const nb = { version: 1, language: "rust", cells: [{ id: "r1", type: "code", source: 'println!("hi");' }] };
    await writeFile(file, JSON.stringify(nb));
    await page.getByLabel("Load notebook").setInputFiles(file);

    await expect(page.getByText("Rust is not installed on this machine")).toBeVisible();
    await expect(page.getByRole("button", { name: "Run All" })).toBeDisabled();
    await expect(cells(page).first().getByRole("button", { name: "Run", exact: true })).toBeDisabled();

    await editor(page, 0).focus();
    await page.keyboard.press("Shift+Enter");
    await expect(cells(page).first().getByRole("alert")).toContainText("Rust is not installed");
    expect(executes).toEqual([]);
    await expect(outputOf(page, 0)).toHaveCount(0);

    await page.getByRole("button", { name: "Open install guide" }).click();
    await expect(dialog(page)).toBeVisible();
    await expect(page.getByTestId("guide-rust")).toHaveClass(/ring-indigo-500/);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
  });
});
