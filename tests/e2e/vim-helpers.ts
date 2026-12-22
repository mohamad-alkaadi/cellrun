import type { Page } from "@playwright/test";
import { expect } from "./fixtures";
import { docText, editor, expectDoc, fillCells, openApp } from "./helpers";

export const pill = (page: Page) => page.getByRole("status", { name: "Vim mode" });

/** Presses a Vim key sequence: single characters are typed, `<Name>` tokens (`<Esc>`, `<C-r>`, `<CR>`) are chords. */
export async function keys(page: Page, seq: string): Promise<void> {
  const NAMED: Record<string, string> = { Esc: "Escape", CR: "Enter", "C-r": "Control+r", "C-v": "Control+v" };
  for (const part of seq.split(/(<[^>]+>)/).filter(Boolean)) {
    if (part.startsWith("<")) await page.keyboard.press(NAMED[part.slice(1, -1)]);
    else await page.keyboard.type(part);
  }
}

/** Opens a notebook whose first cell holds `text`, turns Vim on and parks the cursor at the very start in Normal mode. */
export async function openVim(page: Page, text: string, language = "c"): Promise<void> {
  await openApp(page, language);
  await fillCells(page, [text]);
  await page.getByRole("button", { name: "Vim", exact: true }).click();
  await editor(page, 0).click();
  await expect(pill(page)).toHaveText("NORMAL");
  await keys(page, "gg0");
}

/** Types `@` at the cursor (insert before) and returns the document, then undoes nothing: callers compare the marked text. */
export async function marked(page: Page): Promise<string> {
  await keys(page, "i@<Esc>");
  return docText(page, 0);
}

/** Inserts `@` into `text` at line/column (both zero-based) to build the expected marked document. */
export function withMark(text: string, line: number, col: number): string {
  const rows = text.split("\n");
  rows[line] = rows[line].slice(0, col) + "@" + rows[line].slice(col);
  return rows.join("\n");
}

/** Runs `seq` from the start of `text`, then asserts the cursor sits at line/col. */
export async function expectCursor(page: Page, text: string, seq: string, line: number, col: number): Promise<void> {
  await keys(page, seq);
  expect(await marked(page)).toBe(withMark(text, line, col));
}

/** Runs `seq` and asserts the final document. */
export async function expectKeys(page: Page, seq: string, doc: string): Promise<void> {
  await keys(page, seq);
  await expectDoc(page, 0, doc);
}
