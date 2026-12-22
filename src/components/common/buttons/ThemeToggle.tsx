import { useTheme } from "@/context/ThemeContext";
import { oppositeTheme } from "@/lib/theme/theme";

/** Sun/moon toggle for the light and dark theme; switches without a reload and without effects. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const next = oppositeTheme(theme);
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      data-theme-toggle={theme}
      className="inline-flex items-center gap-1.5 rounded-[2px] border border-rule bg-sheet px-2.5 py-1.5 text-[13px] font-medium leading-none text-ink shadow-[inset_0_-2px_0_var(--c-rule)] hover:bg-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]">
        {theme === "dark" ? (
          <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" />
        ) : (
          <>
            <circle cx="8" cy="8" r="3" />
            <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13" />
          </>
        )}
      </svg>
      <span className="hidden font-mono text-[11px] uppercase tracking-wider sm:inline">{theme}</span>
    </button>
  );
}
