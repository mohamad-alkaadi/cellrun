import { maskFor } from "./masked";
import type { CellImports, Language } from "./types";

const IDENT = /[A-Za-z_$][\w$]*/g;

/** Collects regex matches whose first character survived masking (so not inside a comment or string). */
function live(src: string, masked: string, re: RegExp): RegExpExecArray[] {
  return Array.from(src.matchAll(re)).filter((m) => masked[m.index] === src[m.index]);
}

const nameList = (text: string): string[] =>
  text.split(",").flatMap((p) => p.split(/\bas\b/).pop()?.match(IDENT)?.slice(0, 1) ?? []);

function cImports(src: string, masked: string, cpp: boolean): CellImports {
  const modules = live(src, masked, /^[ \t]*#[ \t]*include[ \t]*[<"]([\w./+-]+)[>"]/gm).map((m) => m[1]);
  const using = live(src, masked, /\busing\s+namespace\s+([\w:]+)/g).map((m) => m[1]);
  const names = cpp ? live(src, masked, /\busing\s+[\w:]+::(\w+)\s*;/g).map((m) => m[1]) : [];
  return { modules: [...modules, ...using], names };
}

function goImports(src: string, masked: string): CellImports {
  const block = live(src, masked, /\bimport\s*(?:\(([^)]*)\)|([^\n(]+))/g).map((m) => m[1] ?? m[2]);
  const specs = block.flatMap((text) => text.split("\n"));
  const parsed = specs.map((s) => /^\s*(?:(\w+)\s+)?"([^"]+)"/.exec(s)).filter((m): m is RegExpExecArray => m !== null);
  return { modules: parsed.map((m) => m[2]), names: parsed.flatMap((m) => (m[1] && m[1] !== "_" && m[1] !== "." ? [m[1]] : [])) };
}

function rustUse(spec: string): CellImports {
  const brace = /^([\w:]*?)(?:::)?\{([^}]*)\}$/.exec(spec.trim());
  if (brace) return { modules: [brace[1]], names: nameList(brace[2]) };
  const path = spec.trim().replace(/\s+as\s+(\w+)$/, "");
  const alias = /\bas\s+(\w+)$/.exec(spec.trim())?.[1];
  const parts = path.split("::");
  const last = parts.pop() ?? "";
  if (last === "*") return { modules: [parts.join("::")], names: [] };
  return { modules: [parts.join("::"), path], names: [alias ?? last] };
}

function rustImports(src: string, masked: string): CellImports {
  const specs = live(src, masked, /\buse\s+([^;]+);/g).map((m) => rustUse(m[1]));
  return { modules: specs.flatMap((s) => s.modules), names: specs.flatMap((s) => s.names) };
}

function jvmImports(src: string, masked: string, language: Language): CellImports {
  const modules: string[] = [];
  const names: string[] = [];
  const re = language === "java" ? /\bimport\s+(static\s+)?([\w.]+(?:\.\*)?)\s*;/g : /\busing\s+(static\s+)?(?:(\w+)\s*=\s*)?([\w.]+)\s*;/g;
  for (const m of live(src, masked, re)) {
    const path = language === "java" ? m[2] : m[3];
    if (language === "csharp" && m[2]) names.push(m[2]);
    if (language === "java" && !path.endsWith("*")) names.push(path.split(".").pop() ?? path);
    modules.push(path);
  }
  return { modules, names };
}

function jsImports(src: string, masked: string): CellImports {
  const found = live(src, masked, /\bimport\s+([^;"']+?)\s+from\s*["']([^"']+)["']/g);
  const names = found.flatMap((m) => {
    const clause = m[1].replace(/\{([^}]*)\}/g, (_, inner: string) => `,${inner},`).replace(/\*\s*as/g, "");
    return nameList(clause.replace(/\btype\b/g, ""));
  });
  return { modules: found.map((m) => m[2]), names };
}

/**
 * Finds the imports of one cell: module keys (headers, namespaces, packages) and named imported symbols.
 * @param source - Cell source.
 * @param language - Notebook language.
 * @returns Module keys and imported names.
 */
export function findImports(source: string, language: Language): CellImports {
  const masked = maskFor(source, language);
  if (language === "c" || language === "cpp") return cImports(source, masked, language === "cpp");
  if (language === "go") return goImports(source, masked);
  if (language === "rust") return rustImports(source, masked);
  if (language === "java" || language === "csharp") return jvmImports(source, masked, language);
  return jsImports(source, masked);
}
