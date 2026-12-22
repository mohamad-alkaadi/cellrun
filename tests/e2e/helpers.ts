import { expect, type Locator, type Page } from "@playwright/test";

export const cells = (page: Page): Locator => page.getByTestId("cell");
export const editor = (page: Page, index: number): Locator => cells(page).nth(index).locator(".cm-content");
export const outputOf = (page: Page, index: number): Locator => cells(page).nth(index).getByTestId("output");

/** Waits until React has hydrated the first cell of a notebook page. */
export async function waitForNotebook(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const card = document.querySelector("[data-cell-id]");
    const ready = !!card?.querySelector(".cm-content");
    return ready && !!card && Object.keys(card).some((k) => k.startsWith("__reactProps"));
  });
}

/** Waits until React has hydrated the home page (the search box has its handlers attached). */
export async function waitForHome(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.querySelector('input[aria-label="Search notebooks"]');
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  });
}

/** Creates a notebook in the (temporary) workspace through the real API and returns its id. */
export async function createNotebook(page: Page, language = "c", title = "E2E notebook"): Promise<string> {
  const res = await page.request.post("/api/projects", { headers: { "x-cellrun-request": "1" }, data: { title, language } });
  expect(res.ok()).toBe(true);
  return (await res.json()).project.id as string;
}

/** Creates a fresh saved notebook, opens it at /notebook/[id] and waits for hydration. Returns the id. */
export async function openApp(page: Page, language = "c"): Promise<string> {
  const id = await createNotebook(page, language);
  await page.goto(`/notebook/${id}`);
  await waitForNotebook(page);
  return id;
}

/** The toolbar save badge. */
export const saveBadge = (page: Page): Locator => page.getByRole("status", { name: "Save status" });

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
    els.map((el) => {
      const lines = el.querySelectorAll(".cm-content .cm-line");
      return lines.length ? Array.from(lines, (l) => l.textContent).join("\n") : (el.querySelector("textarea")?.value ?? el.textContent ?? "");
    }),
  );
}

/** Where keyboard focus is: the cell index and whether it is the editor (edit mode) or the card (command mode). */
export async function focusState(page: Page): Promise<{ index: number; mode: "edit" | "command" | "other" }> {
  return page.evaluate(() => {
    const active = document.activeElement;
    const all = Array.from(document.querySelectorAll("[data-cell-id]"));
    const card = active?.closest("[data-cell-id]") ?? null;
    const mode = active?.tagName === "TEXTAREA" || active?.classList.contains("cm-content") ? "edit" : active === card ? "command" : "other";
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

/** Document text of a code cell (the lines of the CodeMirror editor joined with newlines). */
export async function docText(page: Page, index: number): Promise<string> {
  return cells(page).nth(index).locator(".cm-content .cm-line").evaluateAll((lines) => lines.map((l) => l.textContent).join("\n"));
}

/** Asserts a code cell's document text (polls until it matches). */
export async function expectDoc(page: Page, index: number, text: string): Promise<void> {
  await expect.poll(() => docText(page, index)).toBe(text);
}
