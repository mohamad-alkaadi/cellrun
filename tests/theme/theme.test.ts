import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, THEME_COOKIE, oppositeTheme, parseTheme, themeCookie } from "@/lib/theme/theme";

describe("theme cookie", () => {
  it("defaults to dark when missing", () => {
    expect(DEFAULT_THEME).toBe("dark");
    expect(parseTheme(undefined)).toBe("dark");
  });

  it("accepts exactly dark and light", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("light")).toBe("light");
  });

  it("falls back to dark for anything else", () => {
    for (const bad of ["", "LIGHT", "Light", " light", "blue", "light;x=1", "1", "null"]) expect(parseTheme(bad)).toBe("dark");
  });

  it("toggles to the opposite theme", () => {
    expect(oppositeTheme("dark")).toBe("light");
    expect(oppositeTheme("light")).toBe("dark");
  });

  it("builds a same-site, whole-app cookie", () => {
    expect(THEME_COOKIE).toBe("cellrun_theme");
    expect(themeCookie("light")).toMatch(/^cellrun_theme=light; Path=\/; Max-Age=\d+; SameSite=Lax$/);
  });
});
