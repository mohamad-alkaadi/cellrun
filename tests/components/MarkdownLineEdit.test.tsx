// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import NotebookPage from "@/components/notebook/NotebookPage";
import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";

async function setup() {
  render(
    <NotebookProvider initialCells={[{ id: "m1", type: "markdown", source: "one\ntwo\nthree" }]}>
      <ExecutionProvider>
        <EditorPrefsProvider>
          <ShortcutProvider>
            <NotebookPage />
          </ShortcutProvider>
        </EditorPrefsProvider>
      </ExecutionProvider>
    </NotebookProvider>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Edit" }));
}

const area = () => screen.getByLabelText("Markdown cell") as HTMLTextAreaElement;

describe("line shortcuts in Markdown textareas", () => {
  it("duplicates, moves down and moves up with the same keys", async () => {
    await setup();
    area().focus();
    area().setSelectionRange(1, 1);
    await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    expect(area().value).toBe("one\none\ntwo\nthree");
    expect(area().selectionStart).toBe(5);
    await userEvent.keyboard("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
    expect(area().value).toBe("one\ntwo\none\nthree");
    await userEvent.keyboard("{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}");
    expect(area().value).toBe("one\none\ntwo\nthree");
  });

  it("is a no-op at the first line", async () => {
    await setup();
    area().focus();
    area().setSelectionRange(0, 0);
    await userEvent.keyboard("{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}");
    expect(area().value).toBe("one\ntwo\nthree");
  });
});
