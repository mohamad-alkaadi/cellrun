import type { Completion, CompletionContext, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import { complete, createCellCache } from "../autocomplete/complete";
import type { Candidate, Language, SymbolKind } from "../autocomplete/types";

const TYPES: Record<SymbolKind, string> = {
  function: "function", variable: "variable", type: "class", constant: "constant", keyword: "keyword", module: "namespace",
};
const DETAIL: Record<Candidate["origin"], string | undefined> = {
  cell: "notebook", import: "import", header: "import", stdlib: "stdlib", keyword: undefined,
};

function toCompletion(c: Candidate): Completion {
  return { label: c.label, type: TYPES[c.kind], detail: DETAIL[c.origin] };
}

/** True inside comments and string literals, where suggestions would only be noise. */
function inLiteral(context: CompletionContext): boolean {
  const name = syntaxTree(context.state).resolveInner(context.pos, -1).name;
  return /comment|string/i.test(name);
}

/**
 * Creates a CodeMirror completion source backed by the pure autocomplete library.
 * Our own fuzzy ranking is used (`filter: false`), so `prn` surfaces `printf`.
 * @param getSources - Returns the current source of every code cell (read on each request).
 * @param language - Notebook language.
 * @returns A completion source with a per-cell cache.
 */
export function notebookCompletions(getSources: () => string[], language: Language): CompletionSource {
  const cache = createCellCache();
  return (context): CompletionResult | null => {
    const word = context.matchBefore(/[A-Za-z_$][\w$]*|/);
    if (!word || (word.from === word.to && !context.explicit) || inLiteral(context)) return null;
    const options = complete(word.text, getSources(), language, cache).map(toCompletion);
    return options.length > 0 ? { from: word.from, options, filter: false } : null;
  };
}
