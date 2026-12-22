import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, parsePrefs, prefsCookie, serializePrefs } from "@/lib/editor/prefs";

describe("editor prefs cookie", () => {
  it("defaults to Vim and line numbers off, auto-close and suggestions on", () => {
    expect(parsePrefs(undefined)).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toEqual({ vim: false, lineNumbers: false, autoCloseBrackets: true, suggestions: true });
  });

  it("round-trips and ignores garbage", () => {
    expect(parsePrefs(serializePrefs({ ...DEFAULT_PREFS, vim: true, lineNumbers: true }))).toEqual({ ...DEFAULT_PREFS, vim: true, lineNumbers: true });
    expect(parsePrefs("vim=yes&ln=<script>")).toEqual(DEFAULT_PREFS);
  });

  it("parses auto-close and suggestions, defaulting to on", () => {
    expect(parsePrefs("vim=0&ln=0&cb=0&sg=1")).toMatchObject({ autoCloseBrackets: false, suggestions: true });
    expect(parsePrefs("cb=1&sg=0")).toMatchObject({ autoCloseBrackets: true, suggestions: false });
    expect(parsePrefs("vim=1&ln=0")).toMatchObject({ autoCloseBrackets: true, suggestions: true });
    expect(parsePrefs("cb=maybe&sg=%00")).toMatchObject({ autoCloseBrackets: true, suggestions: true });
    const off = { ...DEFAULT_PREFS, autoCloseBrackets: false, suggestions: false };
    expect(parsePrefs(serializePrefs(off))).toEqual(off);
  });

  it("builds a same-site, path-wide cookie without secrets", () => {
    const cookie = prefsCookie({ ...DEFAULT_PREFS, vim: true });
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(decodeURIComponent(cookie)).toContain("cellrun_editor=vim=1&ln=0");
  });
});
