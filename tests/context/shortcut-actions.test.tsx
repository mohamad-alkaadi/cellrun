// @vitest-environment jsdom
import "../helpers/dom";
import { act, renderHook, waitFor } from "@testing-library/react";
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

/** Renders both contexts with `count` code cells (source = its index). */
function setup(count = 3) {
  const hook = renderHook(() => ({ nb: useNotebook(), ex: useExecution() }), { wrapper });
  for (let i = 1; i < count; i++) act(() => void hook.result.current.nb.addCell("code"));
  hook.result.current.nb.cells.forEach((c, i) => act(() => hook.result.current.nb.editCell(c.id, `cell${i}`)));
  return hook;
}

afterEach(() => vi.unstubAllGlobals());

describe("range execution", () => {
  it("runBefore runs the code cells strictly before the cell in one request and fills each box", async () => {
    const fetchMock = mockExecute();
    const { result } = setup();
    await act(() => result.current.ex.runBefore(result.current.nb.cells[2].id));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(Object.keys(result.current.ex.outputs)).toEqual([result.current.nb.cells[1].id]);
  });

  it("runAfter covers the cell and every code cell after it in one request", async () => {
    const fetchMock = mockExecute();
    const { result } = setup();
    await act(() => result.current.ex.runAfter(result.current.nb.cells[1].id));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.ex.outputs[result.current.nb.cells[0].id]).toBeUndefined();
  });

  it("stops a range after a failing cell", async () => {
    const fetchMock = mockExecute({ exitCode: 1 });
    const { result } = setup();
    await act(() => result.current.ex.runAll());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("runAndInsertBelow inserts a code cell synchronously and runs the original", async () => {
    const fetchMock = mockExecute();
    const { result } = setup(1);
    const first = result.current.nb.cells[0].id;
    let newId = "";
    act(() => { newId = result.current.ex.runAndInsertBelow(first); });
    expect(result.current.nb.cells.map((c) => c.id)).toEqual([first, newId]);
    await waitFor(() => expect(result.current.ex.outputs[first]).toBeDefined());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("toggles output visibility per cell", () => {
    const { result } = setup(1);
    const id = result.current.nb.cells[0].id;
    act(() => result.current.ex.toggleOutput(id));
    expect(result.current.ex.hiddenOutputs[id]).toBe(true);
    act(() => result.current.ex.toggleOutput(id));
    expect(result.current.ex.hiddenOutputs[id]).toBe(false);
  });
});

describe("cell structure actions", () => {
  it("deletes and restores a cell at its previous index (LIFO)", () => {
    const { result } = setup(3);
    const ids = result.current.nb.cells.map((c) => c.id);
    act(() => result.current.nb.deleteCell(ids[1]));
    act(() => result.current.nb.deleteCell(ids[0]));
    expect(result.current.nb.cells.map((c) => c.id)).toEqual([ids[2]]);
    act(() => void result.current.nb.restoreCell());
    expect(result.current.nb.cells.map((c) => c.id)).toEqual([ids[0], ids[2]]);
    act(() => void result.current.nb.restoreCell());
    expect(result.current.nb.cells.map((c) => c.id)).toEqual(ids);
    expect(result.current.nb.restoreCell()).toBeNull();
  });

  it("inserts above, converts type and returns the new ids", () => {
    const { result } = setup(2);
    const [a, b] = result.current.nb.cells.map((c) => c.id);
    let above = "";
    act(() => { above = result.current.nb.addCellAbove("code", b); });
    expect(result.current.nb.cells.map((c) => c.id)).toEqual([a, above, b]);
    act(() => result.current.nb.convertCell(a, "markdown"));
    expect(result.current.nb.cells[0]).toMatchObject({ id: a, type: "markdown", source: "cell0" });
  });
});
