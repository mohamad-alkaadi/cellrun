import { readFile, writeFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { cells, createNotebook, editor, openApp, saveBadge, waitForHome, waitForNotebook } from "./helpers";

const HEADERS = { "x-cellrun-request": "1" };
/** App alerts only (Next adds its own route-announcer alert). */
const appAlert = (page: Page) => page.locator("[role=alert]:not(#__next-route-announcer__)");
const search = (page: Page, text: string) => page.getByLabel("Search notebooks").fill(text);
const rowFor = (page: Page, title: string) => page.getByTestId("recent").filter({ hasText: title });
const rowAction = async (page: Page, title: string, action: string) => {
  await page.getByRole("button", { name: `Actions for ${title}` }).click();
  await page.getByRole("menuitem", { name: action }).click();
};

test.describe("home launcher flow", () => {
  test("create from a language card, edit, Ctrl+S, go home, find in Recents, reopen, rename, export, delete", async ({ page }) => {
    const title = `Flow: a*b? ${Date.now()}`;
    await page.goto("/");
    await waitForHome(page);
    await page.getByRole("button", { name: "New JavaScript notebook" }).click();
    await page.waitForURL(/\/notebook\/nb-[0-9a-f-]{36}$/);
    await waitForNotebook(page);
    const id = page.url().split("/").pop() as string;

    await page.getByLabel("Notebook title").fill(title);
    await editor(page, 0).fill('console.log("saved to disk");');
    await editor(page, 0).focus();
    await expect(saveBadge(page)).toHaveText("Unsaved");
    await page.keyboard.press("Control+s");
    await expect(saveBadge(page)).toHaveText("Saved");

    await page.getByRole("link", { name: "CellRun home" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await waitForHome(page);
    await search(page, title);
    await expect(rowFor(page, title)).toHaveCount(1);
    await expect(rowFor(page, title)).toContainText("JavaScript");

    await rowFor(page, title).getByRole("link", { name: title }).click();
    await page.waitForURL(`**/notebook/${id}`);
    await waitForNotebook(page);
    await expect(editor(page, 0)).toHaveValue('console.log("saved to disk");');
    await expect(page.getByLabel("Notebook title")).toHaveValue(title);

    await page.goto("/");
    await waitForHome(page);
    await search(page, title);
    const renamed = `${title} renamed`;
    await rowAction(page, title, "Rename");
    await page.getByLabel("Notebook title").fill(renamed);
    await page.keyboard.press("Enter");
    await expect(rowFor(page, renamed)).toHaveCount(1);
    await page.reload();
    await waitForHome(page);
    await search(page, renamed);
    await expect(rowFor(page, renamed)).toHaveCount(1);

    const [download] = await Promise.all([page.waitForEvent("download"), rowAction(page, renamed, "Export .json")]);
    const file = test.info().outputPath("home-export.json");
    await download.saveAs(file);
    const exported = JSON.parse(await readFile(file, "utf8"));
    expect(exported).toMatchObject({ version: 1, language: "javascript", cells: [{ source: 'console.log("saved to disk");' }] });
    expect(download.suggestedFilename()).toMatch(/\.json$/);

    await rowAction(page, renamed, "Delete");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(rowFor(page, renamed)).toHaveCount(0);
    const gone = await page.request.get(`/api/projects/${id}`, { headers: HEADERS });
    expect(gone.status()).toBe(404);
  });

  test("search filters Recents live and the Toolchains panel lists every language", async ({ page }) => {
    const stamp = Date.now();
    await page.request.post("/api/projects", { headers: HEADERS, data: { title: `Alpha ${stamp}`, language: "go" } });
    await page.request.post("/api/projects", { headers: HEADERS, data: { title: `Beta ${stamp}`, language: "rust" } });
    await page.goto("/");
    await waitForHome(page);
    await search(page, `Alpha ${stamp}`);
    await expect(page.getByTestId("recent")).toHaveCount(1);
    await search(page, `no-such-notebook-${stamp}`);
    await expect(page.getByText("No notebooks match")).toBeVisible();
    await expect(page.getByLabel("Start a new notebook").getByRole("button")).toHaveCount(8);
    await expect(page.getByLabel("Toolchain status").getByRole("listitem")).toHaveCount(8);
    await page.getByRole("button", { name: /^Toolchains/ }).first().click();
    await expect(page.getByRole("dialog", { name: "Install guide" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Shortcuts" }).click();
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  });

  test("Import notebook saves a legacy .json into the workspace and opens it; bad files are rejected", async ({ page }) => {
    const legacy = { version: 1, language: "rust", cells: [{ id: "r1", type: "code", source: 'println!("legacy");' }] };
    const good = test.info().outputPath("Legacy Demo.json");
    const bad = test.info().outputPath("bad.json");
    await writeFile(good, JSON.stringify(legacy));
    await writeFile(bad, '{"version":1,"language":"cobol","cells":[]}');
    await page.goto("/");
    await waitForHome(page);
    await page.getByLabel("Import notebook file").setInputFiles(bad);
    await expect(appAlert(page)).toContainText("Unsupported notebook language");
    await page.getByLabel("Import notebook file").setInputFiles(good);
    await page.waitForURL(/\/notebook\/nb-/);
    await waitForNotebook(page);
    await expect(editor(page, 0)).toHaveValue('println!("legacy");');
    await expect(page.getByLabel("Notebook title")).toHaveValue("Legacy Demo");
    await expect(page.getByLabel("Language")).toHaveValue("rust");
    await expect(saveBadge(page)).toHaveText("Saved");
  });

  test("a missing or malformed notebook id answers 404 with a clean page and a way home", async ({ request }) => {
    for (const path of ["/notebook/nb-00000000-0000-0000-0000-000000000000", "/notebook/..%2F..%2Fetc%2Fpasswd", "/notebook/nb-%2e%2e"]) {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      const html = await response.text();
      expect(html).toContain("Notebook not found");
      expect(html).toContain("Back to CellRun home");
      expect(html).not.toMatch(/\/tmp|\/home\/|cellrun-e2e/);
    }
  });
});

test.describe("two tabs (optimistic concurrency)", () => {
  test("the stale tab gets a 409 banner; Reload from disk and Overwrite disk both resolve it", async ({ page, context }) => {
    const id = await openApp(page, "javascript");
    const other = await context.newPage();
    await other.goto(`/notebook/${id}`);
    await waitForNotebook(other);

    await editor(page, 0).fill("// from tab A");
    await editor(page, 0).focus();
    await page.keyboard.press("Control+s");
    await expect(saveBadge(page)).toHaveText("Saved");

    await editor(other, 0).fill("// from tab B");
    await editor(other, 0).focus();
    await other.keyboard.press("Control+s");
    const banner = appAlert(other);
    await expect(banner).toContainText("changed on disk");
    await expect(saveBadge(other)).toHaveText("Save failed");

    await other.getByRole("button", { name: "Reload from disk" }).click();
    await expect(editor(other, 0)).toHaveValue("// from tab A");
    await expect(saveBadge(other)).toHaveText("Saved");
    await expect(banner).toHaveCount(0);

    await editor(page, 0).fill("// A again");
    await page.keyboard.press("Control+s");
    await expect(saveBadge(page)).toHaveText("Saved");
    await editor(other, 0).fill("// B wins");
    await editor(other, 0).focus();
    await other.keyboard.press("Control+s");
    await expect(other.getByRole("button", { name: "Overwrite disk" })).toBeVisible();
    await other.getByRole("button", { name: "Overwrite disk" }).click();
    await expect(saveBadge(other)).toHaveText("Saved");

    const disk = await (await page.request.get(`/api/projects/${id}`, { headers: HEADERS })).json();
    expect(disk.notebook.cells[0].source).toBe("// B wins");
    await other.close();
  });
});

test.describe("API guards (real server)", () => {
  test("rejects calls without the client header or from a foreign origin, and never caches", async ({ request }) => {
    expect((await request.get("/api/projects")).status()).toBe(403);
    expect((await request.get("/api/projects", { headers: { ...HEADERS, origin: "https://evil.example" } })).status()).toBe(403);
    const ok = await request.get("/api/projects", { headers: HEADERS });
    expect(ok.status()).toBe(200);
    expect(ok.headers()["cache-control"]).toBe("no-store");
    const stale = await request.put("/api/projects/nb-00000000-0000-0000-0000-000000000000", { headers: HEADERS, data: { expectedRevision: 1, notebook: { version: 1, language: "c", cells: [] } } });
    expect(stale.status()).toBe(404);
    expect(JSON.stringify(await stale.json())).not.toMatch(/\/tmp|\/home|cellrun-e2e/);
  });

  test("a saved title with Windows-forbidden characters round-trips", async ({ page }) => {
    const id = await createNotebook(page, "go", 'CON: a*b?"c"<d>|e');
    const got = await (await page.request.get(`/api/projects/${id}`, { headers: HEADERS })).json();
    expect(got.project.title).toBe('CON: a*b?"c"<d>|e');
    await page.goto(`/notebook/${id}`);
    await waitForNotebook(page);
    await expect(cells(page)).toHaveCount(1);
    await expect(page.getByLabel("Notebook title")).toHaveValue('CON: a*b?"c"<d>|e');
  });
});
