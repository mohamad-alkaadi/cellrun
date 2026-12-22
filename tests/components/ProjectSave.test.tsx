// @vitest-environment jsdom
import "../helpers/dom";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeProjects } from "../helpers/fake-projects";
import { ID, renderProject, SAVED } from "../helpers/project-page";

const badge = () => screen.getByRole("status", { name: "Save status" });
const editor = () => screen.getByLabelText("Code cell") as HTMLTextAreaElement;
const puts = <T extends { method: string }>(calls: T[]) => calls.filter((c) => c.method === "PUT");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("saved notebook", () => {
  it("shows the title, a Saved badge and a Home link", () => {
    installFakeProjects(ID, SAVED);
    renderProject();
    expect(screen.getByLabelText("Notebook title")).toHaveValue("My notebook");
    expect(badge()).toHaveTextContent("Saved");
    expect(screen.getByRole("link", { name: "CellRun home" })).toHaveAttribute("href", "/");
    expect(editor()).toHaveValue("fmt.Println(1)");
  });

  it("Ctrl+S sends PUT with the revision, shows Unsaved → Saved, and never downloads", async () => {
    const server = installFakeProjects(ID, SAVED);
    const create = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: vi.fn() });
    renderProject();
    fireEvent.change(editor(), { target: { value: "changed" } });
    expect(badge()).toHaveTextContent("Unsaved");
    const notPrevented = fireEvent.keyDown(editor(), { key: "s", ctrlKey: true });
    expect(notPrevented).toBe(false);
    await waitFor(() => expect(badge()).toHaveTextContent("Saved"));
    const [put] = puts(server.calls);
    expect(put.url).toBe(`/api/projects/${ID}`);
    expect(put.body).toMatchObject({ expectedRevision: 1, overwrite: false, notebook: { version: 1, language: "go", cells: [{ id: "c1", source: "changed" }] } });
    expect(create).not.toHaveBeenCalled();
    fireEvent.keyDown(editor(), { key: "s", ctrlKey: true });
    await waitFor(() => expect(puts(server.calls)).toHaveLength(2));
    expect(puts(server.calls)[1].body.expectedRevision).toBe(2);
  });

  it("auto-saves once after a quiet period, debouncing rapid edits", async () => {
    vi.useFakeTimers();
    const server = installFakeProjects(ID, SAVED);
    renderProject();
    for (const text of ["a", "ab", "abc"]) fireEvent.change(editor(), { target: { value: text } });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(puts(server.calls)).toHaveLength(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(puts(server.calls)).toHaveLength(1);
    expect(puts(server.calls)[0].body.notebook.cells[0].source).toBe("abc");
    expect(badge()).toHaveTextContent("Saved");
  });

  it("saves a renamed title together with the notebook", async () => {
    const server = installFakeProjects(ID, SAVED);
    renderProject();
    fireEvent.change(screen.getByLabelText("Notebook title"), { target: { value: "Renamed: a*b?" } });
    expect(badge()).toHaveTextContent("Unsaved");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(badge()).toHaveTextContent("Saved"));
    expect(puts(server.calls)[0].body.title).toBe("Renamed: a*b?");
  });

  it("shows a scrubbed failure and recovers on the next save", async () => {
    const server = installFakeProjects(ID, SAVED);
    server.failWith = { status: 507, body: { error: "The disk is full. Free some space and try again.", code: "disk_full" } };
    renderProject();
    fireEvent.change(editor(), { target: { value: "x" } });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Save failed: The disk is full");
    expect(badge()).toHaveTextContent("Save failed");
    server.failWith = null;
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(badge()).toHaveTextContent("Saved"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("409 conflict", () => {
  const conflict = { status: 409, body: { error: "This notebook changed on disk since you opened it.", code: "conflict", revision: 5, updatedAt: "2026-02-02T10:00:00.000Z" } };

  it("offers Reload from disk and Overwrite disk, and Overwrite sends overwrite: true", async () => {
    const server = installFakeProjects(ID, SAVED);
    server.failWith = conflict;
    renderProject();
    fireEvent.change(editor(), { target: { value: "mine" } });
    fireEvent.keyDown(editor(), { key: "s", ctrlKey: true });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Disk version 5");
    expect(badge()).toHaveTextContent("Save failed");
    server.failWith = null;
    await userEvent.click(screen.getByRole("button", { name: "Overwrite disk" }));
    await waitFor(() => expect(badge()).toHaveTextContent("Saved"));
    expect(puts(server.calls).at(-1)?.body).toMatchObject({ overwrite: true, notebook: { cells: [{ source: "mine" }] } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Reload from disk replaces the editor content with the disk version", async () => {
    const server = installFakeProjects(ID, SAVED);
    server.failWith = conflict;
    renderProject();
    fireEvent.change(editor(), { target: { value: "mine" } });
    fireEvent.keyDown(editor(), { key: "s", ctrlKey: true });
    await screen.findByRole("button", { name: "Reload from disk" });
    server.notebook = { version: 1, language: "rust", cells: [{ id: "d1", type: "code", source: "from disk" }] };
    server.revision = 5;
    await userEvent.click(screen.getByRole("button", { name: "Reload from disk" }));
    await waitFor(() => expect(editor()).toHaveValue("from disk"));
    expect(screen.getByLabelText("Language")).toHaveValue("rust");
    expect(badge()).toHaveTextContent("Saved");
    server.failWith = null;
    fireEvent.keyDown(editor(), { key: "s", ctrlKey: true });
    await waitFor(() => expect(puts(server.calls).at(-1)?.body.expectedRevision).toBe(5));
  });

  it("does not auto-save while a conflict is unresolved", async () => {
    vi.useFakeTimers();
    const server = installFakeProjects(ID, SAVED);
    server.failWith = conflict;
    renderProject();
    fireEvent.change(editor(), { target: { value: "a" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(puts(server.calls)).toHaveLength(1);
    fireEvent.change(editor(), { target: { value: "ab" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(puts(server.calls)).toHaveLength(1);
  });
});

describe("file menu", () => {
  it("Save copy creates a titled copy and links to it", async () => {
    const server = installFakeProjects(ID, SAVED);
    renderProject();
    await userEvent.click(screen.getByRole("button", { name: "Save copy" }));
    const link = await screen.findByRole("link", { name: "Open copy" });
    expect(link).toHaveAttribute("href", "/notebook/nb-22222222-2222-2222-2222-222222222222");
    expect(server.calls.find((c) => c.method === "POST")?.body).toMatchObject({ title: "Copy of My notebook", notebook: { language: "go" } });
  });

  it("Export .json downloads a clean standalone notebook without saving", async () => {
    const server = installFakeProjects(ID, SAVED, "a:b");
    let blob: Blob | null = null;
    vi.stubGlobal("URL", { createObjectURL: (b: Blob) => { blob = b; return "blob:x"; }, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    renderProject(SAVED, "a:b");
    await userEvent.click(screen.getByRole("button", { name: "Export .json" }));
    expect(JSON.parse(await (blob as unknown as Blob).text())).toEqual(SAVED);
    expect(server.calls).toHaveLength(0);
    click.mockRestore();
  });

  it("Import .json replaces the cells and marks the notebook Unsaved", async () => {
    installFakeProjects(ID, SAVED);
    renderProject();
    const file = new File([JSON.stringify({ version: 1, language: "c", cells: [{ id: "z", type: "code", source: "int x;" }] })], "n.json");
    await userEvent.upload(screen.getByLabelText("Import .json"), file);
    await waitFor(() => expect(editor()).toHaveValue("int x;"));
    expect(badge()).toHaveTextContent("Unsaved");
  });
});
