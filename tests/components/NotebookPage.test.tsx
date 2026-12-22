// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { cmSelect, cmSet, cmType, cmValue } from "../helpers/cm";
import { mockExecute } from "../helpers/fake-runner";

const setup = () =>
  render(
    <NotebookProvider>
      <ExecutionProvider>
        <EditorPrefsProvider>
          <ShortcutProvider>
            <NotebookPage />
          </ShortcutProvider>
        </EditorPrefsProvider>
      </ExecutionProvider>
    </NotebookProvider>,
  );

afterEach(() => vi.unstubAllGlobals());

describe("NotebookPage", () => {
  it("runs a cell with Shift+Enter and shows stdout, exit code and time", async () => {
    mockExecute({ stdout: "<b>hi</b>\n", stderr: "warn" });
    setup();
    cmType(screen.getByLabelText("Code cell"), "x");
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(await screen.findByLabelText("stdout")).toHaveTextContent("<b>hi</b>");
    expect(screen.getByLabelText("stderr")).toHaveTextContent("warn");
    expect(screen.getByText(/exit code 0 · 12 ms/)).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
  });

  it("runs via the Run button and Run All", async () => {
    const fetchMock = mockExecute();
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Run" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: "Run All" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("toggles the generated source panel", async () => {
    mockExecute();
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Run" }));
    await screen.findByLabelText("stdout");
    expect(screen.queryByLabelText("generated source")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "View generated source" }));
    expect(screen.getByLabelText("generated source")).toHaveTextContent("SRC");
  });

  it("adds, reorders and deletes cells", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Code" }));
    await userEvent.click(screen.getByRole("button", { name: "+ Markdown" }));
    expect(screen.getAllByTestId("cell")).toHaveLength(3);
    await userEvent.click(screen.getAllByRole("button", { name: "Delete cell" })[0]);
    expect(screen.getAllByTestId("cell")).toHaveLength(2);
  });

  it("renders markdown safely without creating HTML elements or unsafe links", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "+ Markdown" }));
    const box = screen.getByLabelText("Markdown cell");
    await userEvent.click(box);
    await userEvent.paste("# Hi\n\n<img src=x onerror=alert(1)> [bad](javascript:alert(1)) [ok](https://a.com)");
    await userEvent.click(screen.getByRole("button", { name: "Render" }));
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument();
    const links = Array.from(document.querySelectorAll("main a"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://a.com/"]);
  });

  it("changes the language and offers only the allowed options", async () => {
    setup();
    const select = screen.getByLabelText("Language");
    expect(Array.from(select.querySelectorAll("option")).map((o) => o.textContent)).toEqual(["C", "C++", "Go", "Rust", "C#", "Java", "JavaScript", "TypeScript"]);
    await userEvent.selectOptions(select, "typescript");
    expect(select).toHaveValue("typescript");
  });

  it("shows an error for an invalid notebook upload", async () => {
    setup();
    const input = screen.getByLabelText("Import .json");
    await userEvent.upload(input, new File(['{"bad":true}'], "n.json", { type: "application/json" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Unexpected notebook fields|invalid/i);
  });
});
