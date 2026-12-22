// @vitest-environment jsdom
import "../helpers/dom";
import { closeBrackets } from "@codemirror/autocomplete";
import { history, undo } from "@codemirror/commands";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import { WRAP_PAIRS, wrapSelectionInput, wrapSelectionSpec } from "@/lib/editor/wrap-selection";

const make = (doc: string, ranges: [number, number][], extra = false) =>
  EditorState.create({
    doc,
    selection: EditorSelection.create(ranges.map(([a, b]) => EditorSelection.range(a, b)), 0),
    extensions: [EditorState.allowMultipleSelections.of(true), ...(extra ? [closeBrackets()] : [])],
  });

const apply = (state: EditorState, open: string) => {
  const spec = wrapSelectionSpec(state, open);
  return spec ? state.update(spec).state : null;
};

describe("wrapSelectionSpec", () => {
  it.each(Object.entries(WRAP_PAIRS))("wraps a selection in %s…%s and keeps the inner text selected", (open, close) => {
    const next = apply(make("a foo b", [[2, 5]]), open)!;
    expect(next.doc.toString()).toBe(`a ${open}foo${close} b`);
    expect(next.sliceDoc(next.selection.main.from, next.selection.main.to)).toBe("foo");
  });

  it("wraps multi-line selections", () => {
    expect(apply(make("a\nb", [[0, 3]]), "{")!.doc.toString()).toBe("{a\nb}");
  });

  it("wraps each of several selections", () => {
    const next = apply(make("foo bar", [[0, 3], [4, 7]]), "(")!;
    expect(next.doc.toString()).toBe("(foo) (bar)");
    expect(next.selection.ranges.map((r) => next.sliceDoc(r.from, r.to))).toEqual(["foo", "bar"]);
  });

  it("keeps a backwards selection backwards", () => {
    const next = apply(make("foo", [[3, 0]]), "[")!;
    expect(next.doc.toString()).toBe("[foo]");
    expect(next.selection.main.head).toBeLessThan(next.selection.main.anchor);
  });

  it("does nothing at an empty caret or for other characters", () => {
    expect(wrapSelectionSpec(make("foo", [[1, 1]]), "(")).toBeNull();
    expect(wrapSelectionSpec(make("foo", [[0, 3]]), "x")).toBeNull();
  });

  it("is the same with closeBrackets on or off", () => {
    expect(apply(make("foo", [[0, 3]], true), '"')!.doc.toString()).toBe('"foo"');
  });
});

describe("wrapSelectionInput", () => {
  const view = (extra: boolean, doc = "foo") =>
    new EditorView({
      state: EditorState.create({
        doc,
        selection: { anchor: 0, head: doc.length },
        extensions: [history(), wrapSelectionInput(), ...(extra ? [closeBrackets()] : [])],
      }),
    });
  const type = (v: EditorView, text: string) => v.state.facet(EditorView.inputHandler).some((h) => h(v, v.state.selection.main.from, v.state.selection.main.to, text, () => v.state.update({})));

  it.each([true, false])("wraps on typing and one undo restores the text (closeBrackets: %s)", (on) => {
    const v = view(on);
    expect(type(v, "(")).toBe(true);
    expect(v.state.doc.toString()).toBe("(foo)");
    undo(v);
    expect(v.state.doc.toString()).toBe("foo");
  });

  it("leaves an empty caret to closeBrackets: pair when on, single char when off", () => {
    const on = view(true, "");
    on.dispatch({ selection: { anchor: 0 } });
    on.state.facet(EditorView.inputHandler).some((h) => h(on, 0, 0, "(", () => on.state.update({ changes: { from: 0, insert: "(" } })));
    expect(on.state.doc.toString()).toBe("()");
    const off = view(false, "");
    off.dispatch({ selection: { anchor: 0 } });
    expect(type(off, "(")).toBe(false);
    expect(off.state.doc.toString()).toBe("");
  });
});
