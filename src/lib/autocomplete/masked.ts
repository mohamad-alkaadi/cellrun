import { maskCSharp } from "../runners/csharp-mask";
import { maskJava } from "../runners/java-mask";
import { maskSource } from "../runners/mask";
import { maskRust } from "../runners/rust-mask";
import type { Language } from "./types";

/**
 * Blanks comments and string/char literal contents so scans never see them (length is preserved).
 * Reuses the maskers of the runners.
 * @param src - Cell source.
 * @param language - Notebook language.
 * @returns Masked copy of identical length.
 */
export function maskFor(src: string, language: Language): string {
  if (language === "csharp") return maskCSharp(src);
  if (language === "java") return maskJava(src);
  if (language === "rust") return maskRust(src);
  return maskSource(src, { rawBackticks: language === "go" });
}
