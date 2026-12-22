import type { Language } from "../runners/types";

export type { Language };

/** Where a suggestion comes from; also drives ranking (cell > import > header > stdlib > keyword). */
export type CompletionOrigin = "cell" | "import" | "header" | "stdlib" | "keyword";

/** What a suggestion is, mapped to a CodeMirror completion type by the editor. */
export type SymbolKind = "function" | "variable" | "type" | "constant" | "keyword" | "module";

/** One candidate suggestion. */
export interface Candidate {
  label: string;
  kind: SymbolKind;
  origin: CompletionOrigin;
  detail?: string;
}

/** Module keys (headers, namespaces, packages) and the named symbols found in one cell. */
export interface CellImports {
  modules: string[];
  names: string[];
}
