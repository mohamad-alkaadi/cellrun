// @vitest-environment jsdom
import "../helpers/dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { mockExecute } from "../helpers/fake-runner";

const setup = () =>
  render(
    <NotebookProvider>
      <ExecutionProvider>
        <ShortcutProvider>
          <NotebookPage />
        </ShortcutProvider>
      </ExecutionProvider>
    </NotebookProvider>,
  );

const editors = () => screen.getAllByLabelText("Code cell") as HTMLTextAreaElement[];
const cards = () => screen.getAllByTestId("cell");
const chord = async (letter: string) => {
  await userEvent.keyboard("{Control>}m{/Control}");
  await userEvent.keyboard(letter);
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("run shortcuts", () => {
  it("Shift+Enter on the last cell runs it and focuses a new trailing cell", async () => {
    const fetchMock = mockExecute();
    setup();
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(cards()).toHaveLength(2);
    await waitFor(() => expect(editors()[1]).toHaveFocus());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(cards()).toHaveLength(3);
  });

  it("Shift+Enter on a non-last cell just moves focus to the next cell", async () => {
    mockExecute();
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(cards()).toHaveLength(2);
    expect(editors()[1]).toHaveFocus();
  });

  it("Ctrl+Enter keeps focus and Alt+Enter inserts a cell below", async () => {
    const fetchMock = mockExecute();
    setup();
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(editors()[0]).toHaveFocus();
    expect(cards()).toHaveLength(1);
    await screen.findByLabelText("stdout");
    await userEvent.keyboard("{Alt>}{Enter}{/Alt}");
    expect(cards()).toHaveLength(2);
    await waitFor(() => expect(editors()[1]).toHaveFocus());
  });

  it("Ctrl+F9, Ctrl+F8 and Ctrl+F10 run the right code cells", async () => {
    const fetchMock = mockExecute();
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(editors()[1]);
    await userEvent.keyboard("{Control>}{F9}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    await userEvent.keyboard("{Control>}{F8}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    await userEvent.keyboard("{Control>}{F10}{/Control}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
  });
});

describe("command mode", () => {
  it("Esc leaves the editor, Enter re-enters, k/j and arrows move between cells", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Escape}");
    expect(cards()[0]).toHaveFocus();
    await userEvent.keyboard("j");
    expect(cards()[1]).toHaveFocus();
    await userEvent.keyboard("k");
    expect(cards()[0]).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(cards()[1]).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(cards()[0]).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(editors()[0]).toHaveFocus();
  });

  it("does not treat k/j as navigation while typing", async () => {
    setup();
    await userEvent.type(editors()[0], "kj");
    expect(editors()[0]).toHaveValue("kj");
  });
});

describe("Ctrl+M chords", () => {
  it("inserts above/below and shows the pending indicator", async () => {
    setup();
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Control>}m{/Control}");
    expect(screen.getByRole("status")).toHaveTextContent("Ctrl+M…");
    await userEvent.keyboard("a");
    expect(screen.queryByRole("status")).toBeNull();
    expect(cards()).toHaveLength(2);
    await waitFor(() => expect(editors()[0]).toHaveFocus());
    await chord("b");
    expect(cards()).toHaveLength(3);
  });

  it("ignores an expired chord", async () => {
    setup();
    await userEvent.click(editors()[0]);
    const now = vi.spyOn(Date, "now");
    now.mockReturnValue(1000);
    await userEvent.keyboard("{Control>}m{/Control}");
    now.mockReturnValue(1000 + 1501);
    await userEvent.keyboard("b");
    now.mockRestore();
    expect(cards()).toHaveLength(1);
    expect(editors()[0]).toHaveValue("b");
  });

  it("deletes with D and restores with Z", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.type(editors()[1], "second");
    await chord("d");
    expect(cards()).toHaveLength(1);
    await chord("z");
    expect(cards()).toHaveLength(2);
    expect(editors()[1]).toHaveValue("second");
  });

  it("converts to Markdown and back to code", async () => {
    setup();
    await userEvent.type(editors()[0], "# hi");
    await chord("m");
    expect(screen.queryByLabelText("Code cell")).toBeNull();
    expect(screen.getByRole("heading", { name: "hi" })).toBeInTheDocument();
    await chord("y");
    expect(editors()[0]).toHaveValue("# hi");
  });

  it("moves the focused cell with K and J", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.type(editors()[1], "two");
    await chord("k");
    expect(editors().map((e) => e.value)).toEqual(["two", ""]);
    await waitFor(() => expect(editors()[0]).toHaveFocus());
    await chord("j");
    expect(editors().map((e) => e.value)).toEqual(["", "two"]);
  });

  it("toggles output with O", async () => {
    mockExecute();
    setup();
    await userEvent.click(editors()[0]);
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await screen.findByLabelText("stdout");
    await chord("o");
    expect(screen.queryByLabelText("stdout")).toBeNull();
    expect(screen.getByText(/Output hidden/)).toBeInTheDocument();
    await chord("o");
    expect(screen.getByLabelText("stdout")).toBeInTheDocument();
  });
});

describe("editor ergonomics", () => {
  it("Tab and Shift+Tab indent and outdent selected lines", async () => {
    setup();
    const box = editors()[0];
    await userEvent.click(box);
    fireEvent.change(box, { target: { value: "a\nb" } });
    box.setSelectionRange(0, 3);
    await userEvent.keyboard("{Tab}");
    expect(editors()[0]).toHaveValue("  a\n  b");
    editors()[0].setSelectionRange(0, 7);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(editors()[0]).toHaveValue("a\nb");
  });

  it("Ctrl+/ toggles // comments", async () => {
    setup();
    fireEvent.change(editors()[0], { target: { value: "x" } });
    editors()[0].focus();
    await userEvent.keyboard("{Control>}/{/Control}");
    expect(editors()[0]).toHaveValue("// x");
    await userEvent.keyboard("{Control>}/{/Control}");
    expect(editors()[0]).toHaveValue("x");
  });

  it("Ctrl+S downloads the notebook instead of the browser dialog", async () => {
    const create = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setup();
    await userEvent.click(editors()[0]);
    const notPrevented = fireEvent.keyDown(editors()[0], { key: "s", ctrlKey: true });
    expect(notPrevented).toBe(false);
    expect(create).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });
});

describe("ShortcutsModal", () => {
  it("opens from the toolbar and closes with Esc before affecting cell focus", async () => {
    setup();
    await userEvent.click(editors()[0]);
    await userEvent.click(screen.getByRole("button", { name: "Shortcuts" }));
    const dialog = screen.getByRole("dialog", { name: "Keyboard shortcuts" });
    expect(dialog).toHaveFocus();
    expect(dialog).toHaveTextContent("Ctrl+F10");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("toggles with Ctrl+M H and closes with the Close button", async () => {
    setup();
    await userEvent.click(editors()[0]);
    await chord("h");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await chord("h");
    expect(screen.queryByRole("dialog")).toBeNull();
    await chord("h");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(editors()[0]).toHaveFocus();
  });

  it("does not run cell chords while open", async () => {
    setup();
    await userEvent.click(editors()[0]);
    await chord("h");
    await chord("b");
    expect(cards()).toHaveLength(1);
  });
});
