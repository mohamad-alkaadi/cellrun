import type { CDialect, CItemKind } from "./c-scanner";

const CONTROL =
  "if|for|while|switch|do|else|return|sizeof|case|goto|throw|new|delete|using|try|catch|typeid|co_return|co_await|co_yield";
const TOK = String.raw`[A-Za-z_][\w:]*(?:\s*<[^;(){}=]*>)?`;
const BASE = String.raw`(?:operator\s*(?:\(\s*\)|[^\s(\w]+|\w+)|~?[A-Za-z_]\w*)`;
const QUAL = String.raw`(?:[A-Za-z_]\w*(?:<[^()]*>)?::)+${BASE}`;
const SUFFIX = String.raw`(?:\s+(?:const|noexcept|override|final|mutable)\b)*(?:\s*->[^;{}]*)?(?:\s*:[^;{}]*)?`;
const HEAD = String.raw`^\s*(?!(?:${CONTROL})\b)(?:(?:${TOK}[\s*&]+)*${QUAL}|(?:${TOK}[\s*&]+)+${BASE})\s*\([^;{}]*\)${SUFFIX}\s*$`;

const TYPE_HEAD = /^\s*(?:typedef|struct|union|enum|class|namespace|inline\s+namespace)\b[^(=]*$/;
const NAMESPACE_HEAD = /^\s*(?:inline\s+)?namespace\b[^(=]*$/;
const BUILTIN = /^(?:unsigned|signed|long|short|int|char|float|double|bool|void|auto|size_t)(?:\s+\w+)*$/;
const TYPED_PARAM = /^(?:[\w:]+(?:<.*>)?[\s*&]+)+\w*$/;

/** Removes a leading `template<...>` clause (balanced angle brackets). */
function stripTemplate(head: string): string {
  const m = /^\s*template\s*</.exec(head);
  if (!m) return head;
  let depth = 1;
  for (let i = m[0].length; i < head.length; i++) {
    if (head[i] === "<") depth++;
    if (head[i] === ">" && --depth === 0) return head.slice(i + 1);
  }
  return head;
}

function preClassify(code: string): CItemKind | null {
  if (/^\s*using\s+(?:namespace\b|[\w:]+\s*;)/.test(code)) return "directive";
  if (/^\s*using\s+\w+\s*=/.test(code) || /^\s*namespace\s+\w+\s*=/.test(code)) return "type";
  const forward = /^\s*(?:class|struct|union|enum(?:\s+class)?)\s+[\w:]+\s*(?::\s*\w+\s*)?;\s*$/;
  return forward.test(code) ? "type" : null;
}

function splitParams(params: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const c of params) {
    if ("<([".includes(c)) depth++;
    if (">)]".includes(c)) depth--;
    if (c === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += c;
  }
  return [...parts, cur];
}

/** A brace-less `T name(args);` is a prototype only if args look like parameter declarations. */
function protoOk(proto: string, literal: boolean): boolean {
  if (literal) return false;
  const params = proto.slice(proto.indexOf("(") + 1, proto.lastIndexOf(")")).trim();
  if (params === "" || params === "void") return true;
  return splitParams(params).every((p) => {
    const t = p.replace(/=.*/s, "").trim();
    return BUILTIN.test(t) || TYPED_PARAM.test(t);
  });
}

/** C++ rules: templates, classes, namespaces, using-declarations, qualified functions. */
export const CPP_DIALECT: CDialect = {
  typeHead: TYPE_HEAD,
  funcHead: new RegExp(HEAD),
  normalize: stripTemplate,
  braceOnly: NAMESPACE_HEAD,
  preClassify,
  protoOk,
};
