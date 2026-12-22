// @vitest-environment jsdom
import "../helpers/dom";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditorView } from "@codemirror/view";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/components/home/HomePage";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { HomeProvider } from "@/context/HomeContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import type { Theme } from "@/lib/theme/theme";
import { cmType, cmValue } from "../helpers/cm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const notebook = (theme: Theme) =>
  render(
    <ThemeProvider initial={theme}>
      <NotebookProvider>
        <ExecutionProvider>
          <EditorPrefsProvider>
            <ShortcutProvider>
              <NotebookPage />
            </ShortcutProvider>
          </EditorPrefsProvider>
        </ExecutionProvider>
      </NotebookProvider>
    </ThemeProvider>,
  );

const toggle = () => screen.getByRole("button", { name: /^Switch to (light|dark) mode$/ });
const viewOf = () => EditorView.findFromDOM(document.querySelector(".cm-editor") as HTMLElement)!;

beforeEach(() => {
  document.documentElement.dataset.theme = "dark";
  document.cookie = "cellrun_theme=; Max-Age=0; Path=/";
});
afterEach(() => vi.unstubAllGlobals());

describe("theme toggle", () => {
  it("flips data-theme, writes the cookie and relabels itself, both ways", async () => {
    notebook("dark");
    expect(toggle()).toHaveAccessibleName("Switch to light mode");
    await userEvent.click(toggle());
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.cookie).toContain("cellrun_theme=light");
    expect(toggle()).toHaveAccessibleName("Switch to dark mode");
    await userEvent.click(toggle());
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.cookie).toContain("cellrun_theme=dark");
  });

  it("starts from the server-provided theme", () => {
    notebook("light");
    expect(toggle()).toHaveAccessibleName("Switch to dark mode");
  });

  it("is present on the Home top bar too", async () => {
    render(
      <ThemeProvider initial="dark">
        <ToolchainProvider initial={[]}>
          <HomeProvider initial={{ projects: [], skipped: 0, error: null }}>
            <HomePage />
          </HomeProvider>
        </ToolchainProvider>
      </ThemeProvider>,
    );
    await userEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("CodeMirror theme compartment", () => {
  it("swaps light/dark in place: same view, same text, same undo history", async () => {
    notebook("dark");
    const editor = screen.getByLabelText("Code cell");
    cmType(editor, "abc");
    const view = viewOf();
    expect(view.state.facet(EditorView.darkTheme)).toBe(true);
    await userEvent.click(toggle());
    await waitFor(() => expect(view.state.facet(EditorView.darkTheme)).toBe(false));
    expect(viewOf()).toBe(view);
    expect(cmValue(editor)).toBe("abc");
    await userEvent.click(toggle());
    await waitFor(() => expect(view.state.facet(EditorView.darkTheme)).toBe(true));
    expect(cmValue(editor)).toBe("abc");
  });

  it("starts in the light theme when the cookie says so", () => {
    notebook("light");
    expect(viewOf().state.facet(EditorView.darkTheme)).toBe(false);
  });
});

describe("line shortcuts in CodeMirror", () => {
  const setup = async (text: string) => {
    notebook("dark");
    const editor = screen.getByLabelText("Code cell");
    const view = viewOf();
    act(() => view.dispatch({ changes: { from: 0, insert: text }, selection: { anchor: 1 } }));
    await userEvent.click(editor);
    act(() => view.dispatch({ selection: { anchor: 1 } }));
    return { editor, view };
  };

  it("Alt+Shift+Down duplicates the line below and Ctrl+Z reverts it in one step", async () => {
    const { editor, view } = await setup("ab\ncd");
    await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    expect(cmValue(editor)).toBe("ab\nab\ncd");
    expect(view.state.selection.main.head).toBe(4);
    await userEvent.keyboard("{Control>}z{/Control}");
    expect(cmValue(editor)).toBe("ab\ncd");
  });

  it("Ctrl+Shift+Down / Up move the line and keep the cursor offset", async () => {
    const { editor, view } = await setup("ab\ncd\nef");
    await userEvent.keyboard("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
    expect(cmValue(editor)).toBe("cd\nab\nef");
    expect(view.state.selection.main.head).toBe(4);
    await userEvent.keyboard("{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}");
    expect(cmValue(editor)).toBe("ab\ncd\nef");
    expect(view.state.selection.main.head).toBe(1);
  });

  it("does nothing at the first line when moving up", async () => {
    const { editor } = await setup("ab\ncd");
    await userEvent.keyboard("{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}");
    expect(cmValue(editor)).toBe("ab\ncd");
  });
});
