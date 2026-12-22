#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HELP, parseArgs, resolveWorkspace } from "./lib/args.mjs";
import { openBrowser } from "./lib/browser.mjs";
import { freePort, serverEnv, startServer, stopServer, waitUntilReady } from "./lib/server.mjs";

// Everything is resolved relative to this script, never the caller's folder, so `cellrun` works from any folder.
const SERVER_JS = fileURLToPath(new URL("../dist/standalone/server.js", import.meta.url));
const PACKAGE_JSON = fileURLToPath(new URL("../package.json", import.meta.url));

function fail(message) {
  console.error(`cellrun: ${message}`);
  process.exit(1);
}

function forwardSignals(child) {
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, () => {
      stopServer(child);
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
  child.on("exit", (code) => process.exit(code ?? 0));
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    return fail(`${error.message}\nRun "cellrun --help" for usage.`);
  }
  if (args.help) return void process.stdout.write(HELP);
  if (args.version) return void console.log(JSON.parse(readFileSync(PACKAGE_JSON, "utf8")).version);
  if (!existsSync(SERVER_JS)) return fail("the app is not built yet. Run `npm run build` in the CellRun folder first.");
  const port = args.port ?? (await freePort());
  const workspace = resolveWorkspace(args.dir);
  const child = startServer(SERVER_JS, serverEnv(port, workspace));
  forwardSignals(child);
  if (!(await waitUntilReady(port, child))) {
    stopServer(child);
    return fail("the server did not start.");
  }
  const url = `http://127.0.0.1:${port}/`;
  console.log(`CellRun is running at ${url}\nWorkspace: ${workspace}\nPress Ctrl+C to stop.`);
  if (args.open) openBrowser(url);
}

main().catch((error) => fail(error.message));
