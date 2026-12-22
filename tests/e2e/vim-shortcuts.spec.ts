import { test as base, expect } from "./fixtures";
import { docText } from "./helpers";
import { expectCursor, expectKeys, keys, openVim, pill } from "./vim-helpers";

/** A save that fails on purpose logs the browser's own "Failed to load resource" error, so this test skips the zero-error gate. */
const failingSave = base.extend({ errorGate: [async ({}, use: () => Promise<void>) => use(), { auto: true }] as never });
const test = base;

const TEXT = "foo bar baz\nline two";

test.describe("Vim: insert & edit", () => {
  const CASES: [string, string, string][] = [
    ["i", "iX<Esc>", "Xfoo bar baz\nline two"],
    ["I", "wIX<Esc>", "Xfoo bar baz\nline two"],
    ["a", "aX<Esc>", "fXoo bar baz\nline two"],
    ["A", "AX<Esc>", "foo bar bazX\nline two"],
    ["o", "oX<Esc>", "foo bar baz\nX\nline two"],
    ["O", "OX<Esc>", "X\nfoo bar baz\nline two"],
    ["ea (append after end of word)", "eaX<Esc>", "fooX bar baz\nline two"],
    ["r", "rZ", "Zoo bar baz\nline two"],
    ["cc", "ccX<Esc>", "X\nline two"],
    ["cw", "cwX<Esc>", "X bar baz\nline two"],
    ["c$", "wc$X<Esc>", "foo X\nline two"],
    ["s", "sX<Esc>", "Xoo bar baz\nline two"],
    ["S", "SX<Esc>", "X\nline two"],
    ["u", "xu", TEXT],
  ];
  for (const [name, seq, doc] of CASES) {
    test(name, async ({ page }) => {
      await openVim(page, TEXT);
      await expectKeys(page, seq, doc);
      await expect(pill(page)).toHaveText("NORMAL");
    });
  }

  test("Ctrl+r redoes and never reloads the page", async ({ page }) => {
    await openVim(page, TEXT);
    await page.evaluate(() => ((window as unknown as { __alive: number }).__alive = 1));
    await keys(page, "xu");
    await expectKeys(page, "<C-r>", "oo bar baz\nline two");
    expect(await page.evaluate(() => (window as unknown as { __alive?: number }).__alive)).toBe(1);
  });
});

test.describe("Vim: motions", () => {
  const M = "one two-three four\nsecond line\n\nthird para\nfourth";
  const CASES: [string, string, number, number][] = [
    ["l", "ll", 0, 2], ["h", "llh", 0, 1], ["j", "j", 1, 0], ["k", "jjk", 1, 0],
    ["w", "ww", 0, 7], ["W", "WW", 0, 14], ["b", "wwb", 0, 4], ["B", "WWB", 0, 4],
    ["0", "ww0", 0, 0], ["$", "$", 0, 17], ["H", "jjjH", 0, 0], ["G", "G", 4, 0], ["gg", "Ggg", 0, 0],
    ["}", "}", 2, 0], ["{", "G{", 2, 0],
  ];
  for (const [name, seq, line, col] of CASES) {
    test(name, async ({ page }) => {
      await openVim(page, M);
      await expectCursor(page, M, seq, line, col);
    });
  }

  const S = "One. Two. Three.";
  test(") moves to the next sentence", async ({ page }) => {
    await openVim(page, S);
    await expectCursor(page, S, ")", 0, 5);
  });

  test("( moves to the start of the sentence", async ({ page }) => {
    await openVim(page, S);
    await expectCursor(page, S, "$(", 0, 10);
  });
});

test.describe("Vim: yank, delete & search", () => {
  const Y = "alpha beta gamma\nsecond\nthird";
  const CASES: [string, string, string][] = [
    ["yy p", "yyjp", "alpha beta gamma\nsecond\nalpha beta gamma\nthird"],
    ["yy P", "jyyP", "alpha beta gamma\nsecond\nsecond\nthird"],
    ["yw", "ywP", "alpha alpha beta gamma\nsecond\nthird"],
    ["y$", "wy$$p", "alpha beta gammabeta gamma\nsecond\nthird"],
    ["dd", "dd", "second\nthird"],
    ["dw", "dw", "beta gamma\nsecond\nthird"],
    ["D", "wD", "alpha \nsecond\nthird"],
    ["x", "x", "lpha beta gamma\nsecond\nthird"],
  ];
  for (const [name, seq, doc] of CASES) {
    test(name, async ({ page }) => {
      await openVim(page, Y);
      await expectKeys(page, seq, doc);
    });
  }

  test("/pattern with Enter, n and N", async ({ page }) => {
    const T = "foo x foo y foo";
    await openVim(page, T);
    await keys(page, "/foo<CR>");
    await expect(pill(page)).toHaveText("NORMAL");
    await expectCursor(page, T, "", 0, 6);
    await keys(page, "u");
    await expectCursor(page, T, "n", 0, 12);
    await keys(page, "u");
    await expectCursor(page, T, "N", 0, 6);
  });

  test("Esc inside the search bar cancels back to Normal, still in the editor", async ({ page }) => {
    await openVim(page, "alpha");
    await keys(page, "/zzz");
    await expect(page.locator(".cm-vim-panel input")).toBeFocused();
    await keys(page, "<Esc>");
    await expect(page.locator(".cm-vim-panel input")).toHaveCount(0);
    await expect(pill(page)).toHaveText("NORMAL");
    await expect(page.locator(".cm-content")).toBeFocused();
    await keys(page, "<Esc>");
    await expect(page.locator("[data-cell-id]").first()).toBeFocused();
  });
});

test.describe("Vim: visual modes & formatting", () => {
  const V = "alpha\nbeta\ngamma";
  const CASES: [string, string, string][] = [
    ["v + d", "vld", "pha\nbeta\ngamma"],
    ["V + d", "Vd", "beta\ngamma"],
    ["V j d", "Vjd", "gamma"],
    ["Ctrl+v block delete (no paste)", "<C-v>jld", "pha\nta\ngamma"],
    [">> indents right", ">>", "  alpha\nbeta\ngamma"],
    ["> with a motion", ">j", "  alpha\n  beta\ngamma"],
    ["V > indents the selection", "Vj>", "  alpha\n  beta\ngamma"],
    ["<< dedents left", ">><<", V],
    ["< with a motion", ">j<j", V],
    ["V < dedents the selection", "Vj>gvj<", "alpha\nbeta\ngamma"],
    ["~ toggles case", "~", "Alpha\nbeta\ngamma"],
    ["3~ toggles three", "3~", "ALPha\nbeta\ngamma"],
    ["v~ toggles the selection", "vl~", "ALpha\nbeta\ngamma"],
  ];
  for (const [name, seq, doc] of CASES) {
    test(name, async ({ page }) => {
      await openVim(page, V);
      await expectKeys(page, seq, doc);
    });
  }

  test("v, V and Ctrl+v show VISUAL and Esc returns to NORMAL", async ({ page }) => {
    await openVim(page, V);
    for (const key of ["v", "V", "<C-v>"]) {
      await keys(page, key);
      await expect(pill(page)).toHaveText("VISUAL");
      await keys(page, "<Esc>");
      await expect(pill(page)).toHaveText("NORMAL");
    }
    await expect(page.locator(".cm-content")).toBeFocused();
    await expect.poll(() => docText(page, 0)).toBe(V);
  });
});

const INDENT: [string, string, string][] = [
  ["c", "int main() {\nreturn 0;\n}", "int main() {\n  return 0;\n}"],
  ["cpp", "int main() {\nreturn 0;\n}", "int main() {\n  return 0;\n}"],
  ["go", "func main() {\nx := 1\n}", "func main() {\n  x := 1\n}"],
  ["rust", "fn main() {\nlet x = 1;\n}", "fn main() {\n  let x = 1;\n}"],
  ["csharp", "class A {\nint x;\n}", "class A {\n  int x;\n}"],
  ["java", "class A {\nint x;\n}", "class A {\n  int x;\n}"],
  ["javascript", "function f() {\nreturn 1;\n}", "function f() {\n  return 1;\n}"],
  ["typescript", "function f(): number {\nreturn 1;\n}", "function f(): number {\n  return 1;\n}"],
];

test.describe("Vim: == auto-indent per language", () => {
  for (const [language, before, after] of INDENT) {
    test(language, async ({ page }) => {
      await openVim(page, before, language);
      await expectKeys(page, "gg=G", after);
    });
  }
});

test.describe("Vim: brackets and quotes", () => {
  const T = "alpha beta";
  const CHARS = ["(", ")", "{", "}", "[", "]", '"', "'", "`"];

  for (const ch of CHARS) {
    test(`${ch} never wraps or inserts in Normal or Visual mode`, async ({ page }) => {
      await openVim(page, T);
      await keys(page, ch);
      await keys(page, "<Esc>");
      await expect.poll(() => docText(page, 0)).toBe(T);
      await keys(page, "gg0ve");
      await keys(page, ch);
      await keys(page, "<Esc>");
      await keys(page, "<Esc>");
      await expect.poll(() => docText(page, 0)).toBe(T);
      await keys(page, "gg0Vl");
      await keys(page, ch);
      await keys(page, "<Esc>");
      await expect.poll(() => docText(page, 0)).toBe(T);
    });
  }

  test("Visual Block ignores bracket keys too", async ({ page }) => {
    await openVim(page, T);
    await keys(page, "<C-v>l(");
    await keys(page, "<Esc>");
    await expect.poll(() => docText(page, 0)).toBe(T);
  });

  test("still wraps a selection in Insert mode", async ({ page }) => {
    await openVim(page, T);
    await keys(page, "i");
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("Shift+ArrowRight");
    await keys(page, "(");
    await expect.poll(() => docText(page, 0)).toBe("(al)pha beta");
  });

  test("still wraps and auto-closes when Vim is off", async ({ page }) => {
    await openVim(page, T);
    await page.getByRole("button", { name: "Vim", exact: true }).click();
    await expect(pill(page)).toHaveCount(0);
    await page.locator(".cm-content").click();
    await page.keyboard.press("Control+a");
    await keys(page, "{");
    await expect.poll(() => docText(page, 0)).toBe("{alpha beta}");
    await page.keyboard.press("End");
    await keys(page, "(");
    await expect.poll(() => docText(page, 0)).toBe("{alpha beta}()");
  });
});

test.describe("Vim: Esc and panel precedence", () => {
  const cellCard = (page: import("@playwright/test").Page) => page.locator("[data-cell-id]").first();

  test("Esc with a pending operator or count clears it first and stays in the editor", async ({ page }) => {
    await openVim(page, "alpha");
    await keys(page, "d<Esc>");
    await expect(page.locator(".cm-content")).toBeFocused();
    await expectKeys(page, "x", "lpha");
    await keys(page, "3<Esc>");
    await expect(page.locator(".cm-content")).toBeFocused();
    await expectKeys(page, "x", "pha");
    await keys(page, "<Esc>");
    await expect(cellCard(page)).toBeFocused();
  });

  test("Esc in Replace and Insert mode returns to Normal first", async ({ page }) => {
    await openVim(page, "alpha");
    await keys(page, "RXY");
    await keys(page, "<Esc>");
    await expect(pill(page)).toHaveText("NORMAL");
    await expect(page.locator(".cm-content")).toBeFocused();
    await expectKeys(page, "iZ<Esc>", "XZYpha");
  });

  test(": bar submits with Enter and cancels with Esc, never reaching the notebook", async ({ page }) => {
    await openVim(page, "alpha");
    await keys(page, ":");
    await expect(page.locator(".cm-vim-panel input")).toBeFocused();
    await keys(page, "<Esc>");
    await expect(page.locator(".cm-vim-panel input")).toHaveCount(0);
    await expect(page.locator(".cm-content")).toBeFocused();
    await keys(page, ":s/alpha/beta/<CR>");
    await expectDocText(page, "beta");
    await expect(page.locator(".cm-content")).toBeFocused();
    await expect(pill(page)).toHaveText("NORMAL");
  });

  test("Ctrl+M chords, Ctrl+S and line shortcuts still work in Normal mode", async ({ page }) => {
    await openVim(page, "alpha");
    const put = page.waitForRequest((r) => r.method() === "PUT" && r.url().includes("/api/projects/"));
    await keys(page, "x");
    await page.keyboard.press("Control+s");
    await put;
    await page.keyboard.press("Alt+Shift+ArrowDown");
    await expectDocText(page, "lpha\nlpha");
    await page.keyboard.press("Control+m");
    await page.keyboard.press("b");
    await expect(page.getByTestId("cell")).toHaveCount(2);
  });
});

async function expectDocText(page: import("@playwright/test").Page, text: string): Promise<void> {
  await expect.poll(() => docText(page, 0)).toBe(text);
}

test.describe("Vim: Ex save & exit commands", () => {
  type Page = import("@playwright/test").Page;
  const isPut = (r: import("@playwright/test").Request) => r.method() === "PUT" && r.url().includes("/api/projects/");
  const cell = (page: Page) => page.locator("[data-cell-id]").first();
  const panel = (page: Page) => page.locator(".cm-vim-panel");
  const putCount = (page: Page): { n: number } => {
    const c = { n: 0 };
    page.on("request", (r) => isPut(r) && (c.n += 1));
    return c;
  };

  test(":w saves right away and says so", async ({ page }) => {
    await openVim(page, "alpha");
    await keys(page, "x");
    const put = page.waitForResponse((r) => isPut(r.request()), { timeout: 1000 });
    await keys(page, ":w<CR>");
    await put;
    await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Saved");
    await expect(panel(page)).toContainText("Notebook saved");
    await expect(page.locator(".cm-content")).toBeFocused();
  });

  for (const cmd of [":wq<CR>", ":x<CR>", "ZZ"]) {
    test(`${cmd.replace("<CR>", "")} saves then leaves to Command mode`, async ({ page }) => {
      await openVim(page, "alpha");
      await keys(page, "x");
      const put = page.waitForResponse((r) => isPut(r.request()), { timeout: 1000 });
      await keys(page, cmd);
      await put;
      await expect(cell(page)).toBeFocused();
      await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Saved");
    });
  }

  failingSave("a failed save keeps :wq and ZZ in the editor with an error", async ({ page }) => {
    await openVim(page, "alpha");
    await page.route("**/api/projects/*", (route) => (route.request().method() === "PUT" ? route.fulfill({ status: 500, body: "{}" }) : route.continue()));
    await keys(page, "x:wq<CR>");
    await expect(panel(page)).toContainText("Save failed");
    await expect(page.locator(".cm-content")).toBeFocused();
    await keys(page, "ZZ");
    await expect(page.locator(".cm-content")).toBeFocused();
  });

  for (const cmd of [":q<CR>", ":qa<CR>"]) {
    test(`${cmd.replace("<CR>", "")} leaves when saved and refuses with unsaved edits`, async ({ page }) => {
      await openVim(page, "alpha");
      await keys(page, "x");
      await keys(page, cmd);
      await expect(panel(page)).toContainText("Unsaved changes");
      await expect(page.locator(".cm-content")).toBeFocused();
      await expect.poll(() => docText(page, 0)).toBe("lpha");
      await keys(page, ":w<CR>");
      await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Saved");
      await keys(page, cmd);
      await expect(cell(page)).toBeFocused();
    });
  }

  for (const cmd of [":q!<CR>", "ZQ"]) {
    test(`${cmd.replace("<CR>", "")} leaves without saving and cancels autosave`, async ({ page }) => {
      await openVim(page, "alpha");
      await keys(page, "x");
      const puts = putCount(page);
      await keys(page, cmd);
      await expect(cell(page)).toBeFocused();
      await page.waitForTimeout(2500);
      expect(puts.n).toBe(0);
      await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Unsaved");
      expect(await docText(page, 0)).toBe("lpha");
    });
  }

  for (const theme of ["dark", "light"]) {
    test(`the : and / bars are visible and themed in ${theme}`, async ({ page }) => {
      await openVim(page, "alpha");
      if (theme === "light") {
        await page.getByRole("button", { name: "Switch to light mode" }).click();
        await page.locator(".cm-content").click();
      }
      for (const open of [":", "/"]) {
        await keys(page, open);
        const input = page.locator(".cm-vim-panel input");
        await expect(input).toBeVisible();
        const box = await page.locator(".cm-vim-panel").boundingBox();
        const host = await page.locator(".cm-editor").boundingBox();
        expect(box && host && box.y + box.height <= host.y + host.height + 1 && box.x >= host.x).toBe(true);
        const colors = await page.locator(".cm-vim-panel").evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el.closest(".cm-panels")!).backgroundColor]);
        expect(colors[0]).not.toBe(colors[1]);
        expect(colors[1]).toBe(theme === "light" ? "rgb(251, 249, 244)" : "rgb(30, 32, 28)");
        await keys(page, "<Esc>");
      }
    });
  }
});
