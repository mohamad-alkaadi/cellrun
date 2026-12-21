import { homedir, tmpdir } from "node:os";

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Removes temp directories, working directory and home paths from text that
 * is returned to the browser.
 * @param text - Compiler or runtime output.
 * @returns The text with internal paths replaced by neutral placeholders.
 */
export function scrubPaths(text: string): string {
  const temp = new RegExp(`${escape(tmpdir())}/cellrun-[A-Za-z0-9]+/?`, "g");
  let out = text.replace(temp, "").replace(/\/(?:tmp|var\/folders\/[^\s]*)\/cellrun-[A-Za-z0-9]+\/?/g, "");
  for (const dir of [process.cwd(), homedir()]) {
    if (dir && dir !== "/") out = out.split(dir).join("~");
  }
  return out.replace(/\/(?:home|Users)\/[^/\s:'"]+/g, "~");
}
