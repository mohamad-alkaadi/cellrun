import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, parsePrefs, prefsCookie, serializePrefs } from "@/lib/editor/prefs";

describe("editor prefs cookie", () => {
  it("defaults to Vim off and line numbers off", () => {
    expect(parsePrefs(undefined)).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toEqual({ vim: false, lineNumbers: false });
  });

  it("round-trips and ignores garbage", () => {
    expect(parsePrefs(serializePrefs({ vim: true, lineNumbers: true }))).toEqual({ vim: true, lineNumbers: true });
    expect(parsePrefs("vim=yes&ln=<script>")).toEqual(DEFAULT_PREFS);
  });

  it("builds a same-site, path-wide cookie without secrets", () => {
    const cookie = prefsCookie({ vim: true, lineNumbers: false });
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(decodeURIComponent(cookie)).toContain("cellrun_editor=vim=1&ln=0");
  });
});
