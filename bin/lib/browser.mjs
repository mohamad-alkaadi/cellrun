import { spawn } from "node:child_process";

const LOCAL_URL = /^http:\/\/127\.0\.0\.1:\d{1,5}\/?$/;

/**
 * Builds the command that opens a URL in the default browser (argument arrays only, never a shell string).
 * @param url - Must be `http://127.0.0.1:<port>/`; anything else is refused.
 * @param platform - Node platform id.
 * @returns `{ command, args }` or null when the URL or platform is not supported.
 */
export function browserCommand(url, platform = process.platform) {
  if (!LOCAL_URL.test(url)) return null;
  if (platform === "win32") return { command: "cmd", args: ["/c", "start", "", url] };
  if (platform === "darwin") return { command: "open", args: [url] };
  if (platform === "linux") return { command: "xdg-open", args: [url] };
  return null;
}

/**
 * Opens the default browser; failures are ignored (the URL is printed anyway).
 * @param url - Local server URL.
 * @returns True when a launcher was started.
 */
export function openBrowser(url) {
  const cmd = browserCommand(url);
  if (!cmd) return false;
  const child = spawn(cmd.command, cmd.args, { stdio: "ignore", detached: true, windowsHide: true, shell: false });
  child.on("error", () => undefined);
  child.unref();
  return true;
}
