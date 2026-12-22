// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/components/home/HomePage";
import { HomeProvider } from "@/context/HomeContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import type { RecentsSnapshot } from "@/lib/home/load-recents";
import type { LanguageAvailability } from "@/lib/runners/availability-types";
import { LANGUAGES } from "@/lib/runners/types";
import type { ProjectMeta } from "@/lib/storage/types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const meta = (n: number, over: Partial<ProjectMeta> = {}): ProjectMeta => ({
  id: `nb-0000000${n}-0000-0000-0000-000000000000`, title: `Notebook ${n}`, language: "go", cellCount: 1, revision: 1,
  updatedAt: `2026-01-${String(10 + n).padStart(2, "0")}T10:00:00.000Z`, ...over,
});
const avail = (missing: string[] = []): LanguageAvailability[] =>
  LANGUAGES.map((language) => (missing.includes(language) ? { language, available: false, missingTools: ["x"] } : { language, available: true, versionLabel: `v-${language}` }));

function setup(projects: ProjectMeta[] = [], missing: string[] = [], extra: Partial<RecentsSnapshot> = {}) {
  return render(
    <ToolchainProvider initial={avail(missing)}>
      <HomeProvider initial={{ projects, skipped: 0, error: null, ...extra }}>
        <HomePage />
      </HomeProvider>
    </ToolchainProvider>,
  );
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const calls = () => (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [string, RequestInit][];

beforeEach(() => {
  push.mockReset();
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(init.body as string) : {};
    if (init?.method === "POST") return json({ project: meta(9, { id: "nb-99999999-0000-0000-0000-000000000000", title: body.title }) }, 201);
    if (init?.method === "PATCH") return json({ project: meta(1, { title: body.title, revision: 2 }) });
    if (init?.method === "DELETE") return json({ ok: true });
    return json({ project: meta(1), notebook: { version: 1, language: "go", cells: [] } });
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("layout", () => {
  it("shows search, toolchain + shortcut buttons, actions, 8 language cards and the right column", () => {
    setup([meta(1)]);
    expect(screen.getByLabelText("Search notebooks")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Toolchains" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Shortcuts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ New notebook" })).toBeInTheDocument();
    expect(screen.getByLabelText("Import notebook file")).toBeInTheDocument();
    expect(within(screen.getByLabelText("Start a new notebook")).getAllByRole("button")).toHaveLength(8);
    expect(within(screen.getByLabelText("Toolchain status")).getByText("v-go")).toBeInTheDocument();
    expect(screen.getByLabelText("Shortcut reminders")).toHaveTextContent("Ctrl+M H");
  });

  it("shows the missing count and opens the install guide from a dimmed card", async () => {
    setup([], ["rust", "java"]);
    expect(screen.getByRole("button", { name: "Toolchains (2 missing)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Rust is not installed. Open install guide" }));
    expect(screen.getByRole("dialog", { name: "Install guide" })).toBeInTheDocument();
    expect(calls()).toHaveLength(0);
  });

  it("opens the shared shortcuts dialog", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Shortcuts" }));
    expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows empty, skipped-file and server-error states", () => {
    setup([], [], { skipped: 2, error: "Could not read or write the workspace folder." });
    expect(screen.getByText(/No notebooks yet/)).toBeInTheDocument();
    expect(screen.getByText(/2 unreadable files/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not read or write the workspace folder.");
  });
});

describe("creating and importing", () => {
  it("an installed language card creates a notebook and opens it", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "New Go notebook" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/notebook/nb-99999999-0000-0000-0000-000000000000"));
    expect(calls()[0][0]).toBe("/api/projects");
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ title: "Untitled Go notebook", language: "go" });
  });

  it("+ New notebook defaults to the first installed language and lets you pick another", async () => {
    setup([], ["c"]);
    await userEvent.click(screen.getByRole("button", { name: "+ New notebook" }));
    const select = screen.getByLabelText("New notebook language");
    expect(select).toHaveValue("cpp");
    expect(screen.getByRole("option", { name: "C (not installed)" })).toBeDisabled();
    await userEvent.selectOptions(select, "typescript");
    await userEvent.click(screen.getByRole("button", { name: "Create notebook" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(JSON.parse(calls()[0][1].body as string).language).toBe("typescript");
  });

  it("imports a valid .json into the workspace using the file name as title", async () => {
    setup();
    const nb = { version: 1, language: "rust", cells: [{ id: "a", type: "code", source: "fn main(){}" }] };
    await userEvent.upload(screen.getByLabelText("Import notebook file"), new File([JSON.stringify(nb)], "Sorting demo.json"));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ title: "Sorting demo", notebook: nb });
  });

  it("rejects an invalid .json without calling the server", async () => {
    setup();
    await userEvent.upload(screen.getByLabelText("Import notebook file"), new File(['{"bad":1}'], "bad.json"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Unexpected notebook fields/);
    expect(calls()).toHaveLength(0);
    expect(push).not.toHaveBeenCalled();
  });
});

describe("recents", () => {
  const many = Array.from({ length: 10 }, (_, i) => meta(i + 1, { language: i % 2 ? "rust" : "go" }));

  it("filters live and toggles See more / See less", async () => {
    setup(many);
    expect(screen.getAllByTestId("recent")).toHaveLength(8);
    await userEvent.click(screen.getByRole("button", { name: "See more" }));
    expect(screen.getAllByTestId("recent")).toHaveLength(10);
    await userEvent.click(screen.getByRole("button", { name: "See less" }));
    expect(screen.getAllByTestId("recent")).toHaveLength(8);
    await userEvent.type(screen.getByLabelText("Search notebooks"), "notebook 10");
    expect(screen.getAllByTestId("recent")).toHaveLength(1);
    await userEvent.clear(screen.getByLabelText("Search notebooks"));
    await userEvent.type(screen.getByLabelText("Search notebooks"), "nothing");
    expect(screen.getByText(/No notebooks match/)).toBeInTheDocument();
  });

  it("renders language badge, linked title and date", () => {
    setup([meta(1)]);
    const row = screen.getByTestId("recent");
    expect(row).toHaveTextContent("Go");
    expect(within(row).getByRole("link", { name: "Notebook 1" })).toHaveAttribute("href", "/notebook/nb-00000001-0000-0000-0000-000000000000");
    expect(row.querySelector("time")).toHaveTextContent(/2026/);
  });

  it("Rename: Enter saves through PATCH and updates the row", async () => {
    setup([meta(1)]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Notebook 1" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    const input = screen.getByLabelText("Notebook title");
    await userEvent.clear(input);
    await userEvent.type(input, "New: name?{Enter}");
    expect(await screen.findByRole("link", { name: "New: name?" })).toBeInTheDocument();
    expect(calls()[0][1].method).toBe("PATCH");
    expect(JSON.parse(calls()[0][1].body as string)).toEqual({ title: "New: name?", expectedRevision: 1 });
  });

  it("Rename: Esc cancels without a request", async () => {
    setup([meta(1)]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Notebook 1" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    await userEvent.type(screen.getByLabelText("Notebook title"), "x{Escape}");
    expect(screen.getByRole("link", { name: "Notebook 1" })).toBeInTheDocument();
    expect(calls()).toHaveLength(0);
  });

  it("Export .json fetches the notebook and downloads it", async () => {
    const create = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setup([meta(1)]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Notebook 1" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Export .json" }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    click.mockRestore();
  });

  it("Delete asks first, then removes the row", async () => {
    setup([meta(1), meta(2)]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Notebook 1" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(calls()).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Notebook 1" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.getAllByTestId("recent")).toHaveLength(1));
    expect(calls()[0][1].method).toBe("DELETE");
  });
});
