// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { DEFAULT_PREFS, type EditorPrefs } from "@/lib/editor/prefs";
import { cmType, cmValue } from "../helpers/cm";

const setup = (prefs?: EditorPrefs) =>
  render(
    <NotebookProvider>
      <ExecutionProvider>
        <EditorPrefsProvider initial={prefs}>
          <ShortcutProvider>
            <NotebookPage />
          </ShortcutProvider>
        </EditorPrefsProvider>
      </ExecutionProvider>
    </NotebookProvider>,
  );

const editor = () => screen.getByLabelText("Code cell");
const gutter = () => document.querySelector(".cm-lineNumbers");

describe("CodeMirror cell editor", () => {
  it("mounts a CodeMirror editor instead of a textarea", () => {
    setup();
    expect(document.querySelector("textarea")).toBeNull();
    expect(editor()).toHaveClass("cm-content");
  });

  it("toggles line numbers with Ctrl+M L and with the toolbar button", async () => {
    setup();
    expect(gutter()).toBeNull();
    await userEvent.click(editor());
    await userEvent.keyboard("{Control>}m{/Control}l");
    await waitFor(() => expect(gutter()).not.toBeNull());
    await userEvent.keyboard("{Control>}m{/Control}l");
    await waitFor(() => expect(gutter()).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Line #" }));
    await waitFor(() => expect(gutter()).not.toBeNull());
  });

  it("keeps the typed text when preferences change (no remount)", async () => {
    setup();
    cmType(editor(), "abc");
    await userEvent.click(screen.getByRole("button", { name: "Vim" }));
    expect(cmValue(editor())).toBe("abc");
    expect(screen.getByRole("status", { name: "Vim mode" })).toHaveTextContent("NORMAL");
  });

  it("shows no mode pill when Vim is off", () => {
    setup();
    expect(screen.queryByRole("status", { name: "Vim mode" })).toBeNull();
  });

  it("Esc leaves a normal editor; with Vim on the first Esc only returns to Normal", async () => {
    setup({ ...DEFAULT_PREFS, vim: true });
    await userEvent.click(editor());
    await userEvent.keyboard("i");
    expect(screen.getByRole("status", { name: "Vim mode" })).toHaveTextContent("INSERT");
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("status", { name: "Vim mode" })).toHaveTextContent("NORMAL");
    expect(editor()).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByTestId("cell")).toHaveFocus();
  });

  it("Ctrl+M chords are not swallowed by Vim", async () => {
    setup({ ...DEFAULT_PREFS, vim: true });
    await userEvent.click(editor());
    await userEvent.keyboard("{Control>}m{/Control}b");
    expect(screen.getAllByTestId("cell")).toHaveLength(2);
  });
});
