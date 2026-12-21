/** Pure parsers for toolchain probe output. No I/O, no version pins. */

/** Splits `1.85.0`-style text into numeric parts; undefined when no version is present. */
function versionParts(text: string, pattern: RegExp): number[] | undefined {
  const m = pattern.exec(text);
  return m ? m.slice(1).map(Number) : undefined;
}

/**
 * Keeps only a version-looking token so binary or home paths never leak into messages.
 * @param text - Raw tool output.
 * @returns A token such as `1.93.1` or `v24.10.0`, or "unknown".
 */
export function safeVersionLabel(text: string): string {
  return /v?\d+(?:\.\d+){0,3}(?:[-+][\w.]+)?/.exec(text)?.[0] ?? "unknown";
}

/**
 * Maps a `rustc --version` string to the newest edition that compiler knows (fallback only).
 * @param versionText - Output of `rustc --version`.
 * @returns "2024" / "2021" / "2018", "" when --edition should be omitted, undefined if unparsable.
 */
export function editionFromRustVersion(versionText: string): string | undefined {
  const v = versionParts(versionText, /rustc (\d+)\.(\d+)/);
  if (!v) return undefined;
  const minor = v[0] > 1 ? Infinity : v[1];
  return minor >= 85 ? "2024" : minor >= 56 ? "2021" : minor >= 31 ? "2018" : "";
}

/**
 * Finds the newest stable edition from `rustc --help`, so future editions need no code change.
 * @param helpText - Output of `rustc --help`.
 * @returns The edition year, or undefined when the help text does not say.
 */
export function editionFromRustHelp(helpText: string): string | undefined {
  const stable = /latest stable edition is (\d{4})/.exec(helpText);
  if (stable) return stable[1];
  const list = /--edition\s+<?((?:\w+\|)+\w+)>?/.exec(helpText);
  const years = (list?.[1].split("|") ?? []).filter((e) => /^\d{4}$/.test(e)).map(Number);
  return years.length ? String(Math.max(...years)) : undefined;
}

/**
 * Extracts `<major>.<minor>` from `go version` output (go1.29.0, go1.20.4, devel go1.28-abc).
 * @param text - Output of `go version`.
 * @returns For example "1.29", or undefined when unparsable.
 */
export function goDirectiveFromVersion(text: string): string | undefined {
  const v = versionParts(text, /go(\d+)\.(\d+)/);
  return v ? `${v[0]}.${v[1]}` : undefined;
}

/**
 * Picks the highest installed .NET SDK major from `dotnet --list-sdks` output.
 * @param text - Output of `dotnet --list-sdks`.
 * @returns A target framework moniker such as "net12.0"; undefined for none or pre-.NET 5 SDKs.
 */
export function tfmFromSdkList(text: string): string | undefined {
  const majors = [...text.matchAll(/^\s*(\d+)\.\d+\.\d+/gm)].map((m) => Number(m[1]));
  const top = majors.length ? Math.max(...majors) : 0;
  return top >= 5 ? `net${top}.0` : undefined;
}

/**
 * Parses `node --version`.
 * @param text - Output such as "v24.10.0".
 * @returns Major and minor numbers, or undefined.
 */
export function parseNodeVersion(text: string): { major: number; minor: number; label: string } | undefined {
  const v = versionParts(text, /v?(\d+)\.(\d+)/);
  return v ? { major: v[0], minor: v[1], label: safeVersionLabel(text) } : undefined;
}

/**
 * Whether `node file.mts` works without flags (type stripping on by default).
 * @param node - Parsed node version.
 * @returns True for 22.18+, 23.6+ and 24+.
 */
export function stripsTypesByDefault(node: { major: number; minor: number }): boolean {
  if (node.major >= 24) return true;
  return (node.major === 23 && node.minor >= 6) || (node.major === 22 && node.minor >= 18);
}

/**
 * Reads the JDK version from `javac -version` (`javac 25.0.5.1`) or `java -version`
 * (`openjdk version "25.0.5.1" 2026-11-17`, `java version "1.8.0_392"`). No version is pinned.
 * @param text - Output of either command.
 * @returns Major number and a path-free label, or undefined when unparsable.
 */
export function parseJdkVersion(text: string): { major: number; label: string } | undefined {
  const m = /(?:javac\s+|version\s+")(\d+(?:[._]\d+)*(?:-[\w.]+)?)/.exec(text);
  if (!m) return undefined;
  const parts = m[1].replace(/-.*/, "").split(/[._]/).map(Number);
  return { major: parts[0] === 1 && parts.length > 1 ? parts[1] : parts[0], label: m[1] };
}
