import { expect, type Locator, type Page } from "@playwright/test";

export const cells = (page: Page): Locator => page.getByTestId("cell");
export const editor = (page: Page, index: number): Locator => cells(page).nth(index).locator("textarea");
export const outputOf = (page: Page, index: number): Locator => cells(page).nth(index).getByTestId("output");

/** Opens the app and waits until React has hydrated the first cell. */
export async function openApp(page: Page): Promise<void> {
  await page.goto("/");
  await page.waitForFunction(() => {
    const el = document.querySelector("[data-cell-id=cell-initial] textarea");
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  });
}

/** Selects a language through the dropdown. */
export async function selectLanguage(page: Page, language: string): Promise<void> {
  await page.getByLabel("Language").selectOption(language);
}

/** Fills the first cell and appends one more code cell per extra source. */
export async function fillCells(page: Page, sources: string[]): Promise<void> {
  for (let i = 0; i < sources.length; i++) {
    if (i > 0) await page.getByRole("button", { name: "+ Code" }).click();
    await expect(cells(page)).toHaveCount(i + 1);
    await editor(page, i).fill(sources[i]);
  }
}

/** Source text of every cell, in order. */
export async function sources(page: Page): Promise<string[]> {
  return page.locator("[data-cell-id]").evaluateAll((els) =>
    els.map((el) => el.querySelector("textarea")?.value ?? el.textContent ?? ""),
  );
}

/** Where keyboard focus is: the cell index and whether it is the editor (edit mode) or the card (command mode). */
export async function focusState(page: Page): Promise<{ index: number; mode: "edit" | "command" | "other" }> {
  return page.evaluate(() => {
    const active = document.activeElement;
    const all = Array.from(document.querySelectorAll("[data-cell-id]"));
    const card = active?.closest("[data-cell-id]") ?? null;
    const mode = active?.tagName === "TEXTAREA" ? "edit" : active === card ? "command" : "other";
    return { index: card ? all.indexOf(card) : -1, mode };
  });
}

/** Runs a Ctrl+M chord: the prefix then the second key. */
export async function chord(page: Page, key: string): Promise<void> {
  await page.keyboard.press("Control+m");
  await page.keyboard.press(key);
}

/** Records every request to /api/execute. */
export function trackExecute(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/execute")) urls.push(req.url());
  });
  return urls;
}
