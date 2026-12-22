import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";

/**
 * Finds a free port on 127.0.0.1 (the OS picks it).
 * @returns The port number.
 */
export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/**
 * Environment for the Next.js server: bound to loopback only, workspace already absolute.
 * @param port - Port to listen on.
 * @param workspace - Absolute workspace folder.
 * @param base - Parent environment (PATH etc. is kept so compilers are found).
 * @returns The child environment.
 */
export function serverEnv(port, workspace, base = process.env) {
  return { ...base, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(port), CELLRUN_WORKSPACE: workspace, CELLRUN_CLI: "1" };
}

/**
 * Starts the standalone server with the current Node binary and an argument array (no shell).
 * @param serverJs - Absolute path to the built `server.js`.
 * @param env - Child environment.
 * @returns The child process.
 */
export function startServer(serverJs, env) {
  return spawn(process.execPath, [serverJs], { cwd: path.dirname(serverJs), env, stdio: ["ignore", "inherit", "inherit"], windowsHide: true });
}

/**
 * Polls the server until it answers or the child dies.
 * @param port - Server port.
 * @param child - The server process.
 * @param timeoutMs - Give up after this long.
 * @returns True once `/` answered.
 */
export async function waitUntilReady(port, child, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && child.exitCode === null) {
    try {
      await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) });
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return false;
}

/**
 * Stops the server and its children: `taskkill /T /F` on Windows, SIGTERM elsewhere.
 * @param child - The server process.
 */
export function stopServer(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  else child.kill("SIGTERM");
}
