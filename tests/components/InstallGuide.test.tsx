// @vitest-environment jsdom
import "../helpers/dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import { LANGUAGES } from "@/lib/runners/types";
import { cmSelect, cmSet, cmType, cmValue } from "../helpers/cm";
import { mockExecute } from "../helpers/fake-runner";

const avail = (missing: string[]) =>
  LANGUAGES.map((language) =>
    missing.includes(language)
      ? { language, available: false, missingTools: ["tool"] }
      : { language, available: true, versionLabel: "1.0" },
  );

const setup = (missing: string[] = ["rust", "java"], language: "c" | "rust" = "c") =>
  render(
    <ToolchainProvider initial={avail(missing)}>
      <NotebookProvider initialLanguage={language}>
        <ExecutionProvider>
          <EditorPrefsProvider>
            <ShortcutProvider>
              <NotebookPage />
            </ShortcutProvider>
          </EditorPrefsProvider>
        </ExecutionProvider>
      </NotebookProvider>
    </ToolchainProvider>,
  );

afterEach(() => vi.unstubAllGlobals());

describe("language selector", () => {
  it("keeps missing languages visible but disabled", () => {
    setup();
    const rust = screen.getByRole("option", { name: "Rust (not installed)" });
    expect(rust).toBeDisabled();
    expect(screen.getByRole("option", { name: "Go" })).toBeEnabled();
  });
});

describe("setup badge and modal", () => {
  it("shows the missing count and opens the guide on a missing language", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Setup (2 missing)" }));
    const dialog = screen.getByRole("dialog", { name: "Install guide" });
    const cards = within(dialog).getAllByTestId(/guide-/);
    expect(cards[0]).toHaveAttribute("data-testid", "guide-rust");
    expect(within(dialog).getByTestId("guide-go")).toHaveTextContent("Installed");
  });

  it("stays reachable as a status button when everything is installed", async () => {
    setup([]);
    await userEvent.click(screen.getByRole("button", { name: "Toolchains" }));
    expect(screen.getByRole("dialog", { name: "Install guide" })).toBeInTheDocument();
  });

  it("switches commands per OS and copies them", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    setup(["java"]);
    await userEvent.click(screen.getByRole("button", { name: "Setup (1 missing)" }));
    expect(screen.getByLabelText("Java commands")).toHaveTextContent("default-jdk");
    await userEvent.click(screen.getByRole("tab", { name: "macOS (Homebrew)" }));
    expect(screen.getByLabelText("Java commands")).toHaveTextContent("brew install openjdk");
    await userEvent.click(screen.getByRole("button", { name: "Copy Java commands" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("brew install openjdk"));
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("shows graceful feedback when the clipboard is unavailable", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
    setup(["java"]);
    await userEvent.click(screen.getByRole("button", { name: "Setup (1 missing)" }));
    await userEvent.click(screen.getByRole("button", { name: "Copy Java commands" }));
    expect(await screen.findByText(/Copy failed/)).toBeInTheDocument();
  });

  it("re-checks via ?refresh=1 and updates the selector immediately", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ languages: avail([]) }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    setup(["rust"]);
    await userEvent.click(screen.getByRole("button", { name: "Setup (1 missing)" }));
    await userEvent.click(screen.getByRole("button", { name: "Re-check toolchains" }));
    await waitFor(() => expect(screen.getByRole("option", { name: "Rust" })).toBeEnabled());
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("/api/toolchains?refresh=1");
  });

  it("closes on Escape without leaking the key to notebook shortcuts", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Setup (2 missing)" }));
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Install guide" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Install guide" })).toBeNull();
  });
});

describe("loaded notebook for a missing language", () => {
  it("shows the banner, disables running and opens the guide", async () => {
    const fetchMock = mockExecute();
    setup(["rust"], "rust");
    expect(screen.getByRole("status")).toHaveTextContent(/Rust is not installed/);
    expect(screen.getByRole("button", { name: "Run All" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Run" })).toBeDisabled();
    cmType(screen.getByLabelText("Code cell"), "x");
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(await screen.findByRole("alert")).toHaveTextContent(/not installed/);
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Open install guide" }));
    expect(screen.getByRole("dialog", { name: "Install guide" })).toBeInTheDocument();
  });

  it("loading a .json notebook for a missing language keeps it editable and disables running", async () => {
    setup(["rust"]);
    const nb = { version: 1, language: "rust", cells: [{ id: "a", type: "code", source: "let x = 1;" }] };
    const file = new File([JSON.stringify(nb)], "nb.json", { type: "application/json" });
    await userEvent.upload(screen.getByLabelText("Import .json"), file);
    expect(await screen.findByText(/Rust is not installed/)).toBeInTheDocument();
    expect(cmValue(screen.getByLabelText("Code cell"))).toBe("let x = 1;");
    expect(screen.getByLabelText("Code cell")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Run All" })).toBeDisabled();
  });
});
