// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { createInitialCell, insertionIndex } from "@/lib/notebook/cells";
import { cmSelect, cmSet, cmType, cmValue } from "../helpers/cm";
import { mockExecute } from "../helpers/fake-runner";

const page = (
  <NotebookProvider>
    <ExecutionProvider>
      <EditorPrefsProvider>
        <ShortcutProvider>
          <NotebookPage />
        </ShortcutProvider>
      </EditorPrefsProvider>
    </ExecutionProvider>
  </NotebookProvider>
);
const editors = () => screen.getAllByLabelText("Code cell") as HTMLElement[];
const ids = () => screen.getAllByTestId("cell").map((c) => c.getAttribute("data-cell-id"));
const bodies = (fetchMock: ReturnType<typeof mockExecute>) =>
  fetchMock.mock.calls.map((call) => JSON.parse((call as unknown as [string, { body: string }])[1].body));

afterEach(() => vi.unstubAllGlobals());

describe("first-cell id (hydration regression)", () => {
  it("renders the same cell id on every server render and on the client", () => {
    const first = renderToString(page).match(/data-cell-id="([^"]+)"/)?.[1];
    const second = renderToString(page).match(/data-cell-id="([^"]+)"/)?.[1];
    expect(first).toBeDefined();
    expect(first).toBe(second);
    expect(first).toBe(createInitialCell().id);
    render(page);
    expect(ids()).toEqual([first]);
  });

  it("appends instead of inserting at the top when the reference id is unknown", () => {
    const cells = [createInitialCell(), { ...createInitialCell(), id: "b" }];
    expect(insertionIndex(cells, "nope")).toBe(1);
    expect(insertionIndex(cells)).toBe(1);
    expect(insertionIndex(cells, "cell-initial")).toBe(0);
  });
});

describe("Shift+Enter on the first cell", () => {
  it("calls the runner with the cell source, adds a trailing cell and focuses it", async () => {
    const fetchMock = mockExecute();
    render(page);
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("int x;{Shift>}{Enter}{/Shift}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(bodies(fetchMock)[0]).toEqual({ language: "c", cellsUpToN: ["int x;"] });
    expect(ids()).toHaveLength(2);
    await waitFor(() => expect(editors()[1]).toHaveFocus());
    expect(await screen.findByLabelText("stdout")).toBeInTheDocument();
  });
});

describe("Alt+Enter on the first cell", () => {
  it("inserts strictly after the current cell and runs the original cell", async () => {
    const fetchMock = mockExecute();
    render(page);
    const original = ids()[0];
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("int y;{Alt>}{Enter}{/Alt}");
    const after = ids();
    expect(after).toHaveLength(2);
    expect(after[0]).toBe(original);
    expect(after[1]).not.toBe(original);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(bodies(fetchMock)[0]).toEqual({ language: "c", cellsUpToN: ["int y;"] });
    expect(cmValue(editors()[0])).toBe("int y;");
    await waitFor(() => expect(editors()[1]).toHaveFocus());
  });

  it("inserts below a middle cell and runs only code up to that cell", async () => {
    const fetchMock = mockExecute();
    render(page);
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    const [a, b, c] = ids();
    cmType(editors()[0], "A");
    cmType(editors()[1], "B");
    cmType(editors()[2], "C");
    await userEvent.click(editors()[1]);
    await userEvent.keyboard("{Alt>}{Enter}{/Alt}");
    expect(ids().filter((id) => id === a || id === b || id === c)).toEqual([a, b, c]);
    expect(ids().indexOf(b) + 1).toBe(ids().findIndex((id) => ![a, b, c].includes(id!)));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(bodies(fetchMock)[0].cellsUpToN).toEqual(["A", "B"]);
  });
});

describe("other run keys on the first cell", () => {
  it("Ctrl+Enter, Ctrl+F8, Ctrl+F9 and Ctrl+F10 send the right payloads", async () => {
    const fetchMock = mockExecute();
    render(page);
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("P{Control>}{Enter}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(bodies(fetchMock)[0].cellsUpToN).toEqual(["P"]);
    await userEvent.keyboard("{Control>}{F9}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await userEvent.keyboard("{Control>}{F10}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    await userEvent.keyboard("{Control>}{F8}{/Control}");
    await new Promise((r) => setTimeout(r, 50));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
