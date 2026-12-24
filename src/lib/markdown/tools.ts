import type { FormatAction } from "./format";

/** One toolbar button: the action it runs, its visible glyph, accessible name and tooltip. */
export interface Tool {
  action: FormatAction;
  glyph: string;
  label: string;
  hint: string;
}

/** Toolbar buttons in display order; the `hint` shows the keyboard shortcut where there is one. */
export const TOOLS: readonly Tool[] = [
  { action: "heading", glyph: "H", label: "Heading", hint: "Heading: cycles # / ## / ###" },
  { action: "bold", glyph: "B", label: "Bold", hint: "Bold (Ctrl+B)" },
  { action: "italic", glyph: "I", label: "Italic", hint: "Italic (Ctrl+I)" },
  { action: "strike", glyph: "S", label: "Strikethrough", hint: "Strikethrough" },
  { action: "code", glyph: "<>", label: "Inline code", hint: "Inline code (Ctrl+E)" },
  { action: "link", glyph: "Link", label: "Link", hint: "Link (Ctrl+K)" },
  { action: "quote", glyph: "❝", label: "Quote", hint: "Block quote" },
  { action: "numbered", glyph: "1.", label: "Numbered list", hint: "Numbered list" },
  { action: "bullets", glyph: "•", label: "Bulleted list", hint: "Bulleted list" },
  { action: "tasks", glyph: "☐", label: "Task list", hint: "Task list (checkboxes)" },
  { action: "codeblock", glyph: "{ }", label: "Code block", hint: "Fenced code block" },
  { action: "table", glyph: "Table", label: "Table", hint: "Insert a table" },
  { action: "rule", glyph: "—", label: "Horizontal rule", hint: "Horizontal rule" },
];
