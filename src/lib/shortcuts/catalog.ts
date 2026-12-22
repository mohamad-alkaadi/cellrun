/** One row of the shortcuts cheatsheet. */
export interface ShortcutInfo {
  keys: string;
  label: string;
}

/** A titled group of shortcuts. */
export interface ShortcutGroupInfo {
  title: string;
  items: ShortcutInfo[];
}

/** Shortcut documentation shown in the cheatsheet modal. */
export const SHORTCUT_GROUPS: ShortcutGroupInfo[] = [
  {
    title: "Run",
    items: [
      { keys: "Shift+Enter", label: "Run cell and select next (adds one at the end)" },
      { keys: "Ctrl+Enter", label: "Run cell and stay" },
      { keys: "Alt+Enter", label: "Run cell and insert a code cell below" },
      { keys: "Ctrl+F9", label: "Run all code cells" },
      { keys: "Ctrl+F8", label: "Run code cells before this cell" },
      { keys: "Ctrl+F10", label: "Run this cell and all after it" },
    ],
  },
  {
    title: "Cells (Ctrl+M, then key)",
    items: [
      { keys: "Ctrl+M A / B", label: "Insert code cell above / below" },
      { keys: "Ctrl+M D / Z", label: "Delete cell / undo delete" },
      { keys: "Ctrl+M M / Y", label: "Convert to Markdown / code" },
      { keys: "Ctrl+M K / J", label: "Move cell up / down" },
      { keys: "Ctrl+M O", label: "Toggle output" },
      { keys: "Ctrl+M L", label: "Toggle line numbers in code cells" },
      { keys: "Ctrl+M H", label: "Show or hide this cheatsheet" },
    ],
  },
  {
    title: "Navigation",
    items: [
      { keys: "Esc", label: "Leave the editor (command mode); with Vim on, Esc first returns to Normal mode" },
      { keys: "Enter", label: "Edit the selected cell (command mode)" },
      { keys: "↑ / ↓ or K / J", label: "Previous / next cell (command mode)" },
    ],
  },
  {
    title: "Editor & file",
    items: [
      { keys: "Tab / Shift+Tab", label: "Indent / outdent line or selection" },
      { keys: "Ctrl+/", label: "Toggle // comment" },
      { keys: "Alt+Shift+↓", label: "Duplicate line (or selected lines) below" },
      { keys: "Ctrl+Shift+↓", label: "Move line (or selected lines) down" },
      { keys: "Ctrl+Shift+↑", label: "Move line (or selected lines) up" },
      { keys: "Ctrl+Space", label: "Open suggestions (Enter or Tab accepts)" },
      { keys: "Ctrl+S", label: "Save notebook" },
    ],
  },
];
