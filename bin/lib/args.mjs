import os from "node:os";
import path from "node:path";

export const HELP = `Usage: cellrun [folder] [options]

Starts CellRun on 127.0.0.1 and opens it in your default browser.

Options:
  --dir <path>    Workspace folder for notebooks (default: ~/CellRun).
                  A single positional folder works too: cellrun .
  --port <n>      Port to listen on (default: a free port is picked).
  --no-open       Do not open the browser.
  -h, --help      Show this help.
  -v, --version   Show the version.

Press Ctrl+C (or use "Quit server" in the app) to stop.
`;

/**
 * Parses a port number.
 * @param text - Raw option value.
 * @returns An integer between 1 and 65535.
 */
export function parsePort(text) {
  const port = Number(text);
  if (!/^\d+$/.test(String(text ?? "")) || port < 1 || port > 65535) throw new Error(`Invalid port: ${text}`);
  return port;
}

function takeValue(argv, i, flag) {
  const value = argv[i + 1];
  if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value.`);
  return value;
}

/**
 * Parses CLI arguments (no side effects).
 * @param argv - Arguments after the script name.
 * @returns `{ dir, port, open, help, version }`; dir/port are undefined when not given.
 */
export function parseArgs(argv) {
  const out = { dir: undefined, port: undefined, open: true, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    if (flag === "--help" || flag === "-h") out.help = true;
    else if (flag === "--version" || flag === "-v") out.version = true;
    else if (flag === "--no-open") out.open = false;
    else if (flag === "--dir" || flag === "--port") {
      const value = inline ?? takeValue(argv, i++, flag);
      if (flag === "--dir") out.dir = setOnce(out.dir, value, "folder");
      else out.port = parsePort(value);
    } else if (arg.startsWith("-") && arg !== "-") throw new Error(`Unknown option: ${arg}`);
    else out.dir = setOnce(out.dir, arg, "folder");
  }
  return out;
}

function setOnce(current, value, what) {
  if (current !== undefined) throw new Error(`Only one ${what} may be given.`);
  return value;
}

/**
 * Resolves the workspace folder against the caller's directory (never the server's own cwd).
 * @param dir - Folder from the command line, or undefined.
 * @param cwd - The caller's working directory.
 * @param home - The user's home directory.
 * @returns An absolute path.
 */
export function resolveWorkspace(dir, cwd = process.cwd(), home = os.homedir()) {
  return dir === undefined ? path.join(home, "CellRun") : path.resolve(cwd, dir);
}
