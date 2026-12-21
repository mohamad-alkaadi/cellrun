// @vitest-environment jsdom
import "../helpers/dom";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExecutionProvider, useExecution } from "@/context/ExecutionContext";
import { NotebookProvider, useNotebook } from "@/context/NotebookContext";
import { mockExecute } from "../helpers/fake-runner";

const wrapper = ({ children }: { children: ReactNode }) => (
  <NotebookProvider>
    <ExecutionProvider>{children}</ExecutionProvider>
  </NotebookProvider>
);
const both = () => renderHook(() => ({ nb: useNotebook(), ex: useExecution() }), { wrapper });

afterEach(() => vi.unstubAllGlobals());

describe("NotebookContext", () => {
  it("starts with one empty code cell and C selected", () => {
    const { result } = both();
    expect(result.current.nb.cells).toHaveLength(1);
    expect(result.current.nb.language).toBe("c");
  });

  it("adds, edits, reorders and deletes cells", () => {
    const { result } = both();
    act(() => result.current.nb.addCell("markdown"));
    expect(result.current.nb.cells.map((c) => c.type)).toEqual(["code", "markdown"]);
    const [first, second] = result.current.nb.cells;
    act(() => result.current.nb.editCell(first.id, "int x;"));
    act(() => result.current.nb.shiftCell(second.id, -1));
    expect(result.current.nb.cells[1].source).toBe("int x;");
    act(() => result.current.nb.deleteCell(first.id));
    expect(result.current.nb.cells).toHaveLength(1);
  });

  it("loads a valid file and rejects an invalid one", async () => {
    const { result } = both();
    const good = new File([JSON.stringify({ version: 1, language: "typescript", cells: [{ id: "q", type: "code", source: "1" }] })], "n.json");
    let ok = false;
    await act(async () => { ok = await result.current.nb.loadNotebook(good); });
    expect(ok).toBe(true);
    expect(result.current.nb.language).toBe("typescript");
    await act(async () => { ok = await result.current.nb.loadNotebook(new File(["{\"x\":1}"], "b.json")); });
    expect(ok).toBe(false);
    expect(result.current.nb.fileError).toBeTruthy();
    expect(result.current.nb.cells[0].id).toBe("q");
  });
});

describe("ExecutionContext", () => {
  it("runs a cell with cells 1..N and stores the output", async () => {
    const fetchMock = mockExecute();
    const { result } = both();
    act(() => result.current.nb.addCell("code"));
    const [a, b] = result.current.nb.cells;
    act(() => { result.current.nb.editCell(a.id, "A"); result.current.nb.editCell(b.id, "B"); });
    await act(async () => { await result.current.ex.runCell(a.id); });
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent).toEqual({ language: "c", cellsUpToN: ["A"] });
    expect(result.current.ex.outputs[a.id].result?.stdout).toBe("hello\n");
  });

  it("run all stops at the first failing cell", async () => {
    const fetchMock = mockExecute({ exitCode: 1 });
    const { result } = both();
    act(() => result.current.nb.addCell("code"));
    await act(async () => { await result.current.ex.runAll(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("records an error output when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Nope." }), { status: 400 })));
    const { result } = both();
    const id = result.current.nb.cells[0].id;
    await act(async () => { await result.current.ex.runCell(id); });
    expect(result.current.ex.outputs[id].error).toBe("Nope.");
  });

  it("toggles generated source and clears outputs", async () => {
    mockExecute();
    const { result } = both();
    act(() => result.current.ex.toggleSource());
    expect(result.current.ex.showSource).toBe(true);
    await act(async () => { await result.current.ex.runCell(result.current.nb.cells[0].id); });
    act(() => result.current.ex.clearOutputs());
    expect(result.current.ex.outputs).toEqual({});
  });
});
