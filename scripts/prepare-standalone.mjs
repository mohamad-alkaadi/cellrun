// Completes `.next/standalone` (Next copies neither static assets nor public/) and stages it in `dist/standalone`,
// a non-dot folder that `npm pack` can ship. Runs after `next build`; works on Windows, macOS and Linux.
import { cp, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const staged = path.join(root, "dist", "standalone");

async function exists(target) {
  return stat(target).then(() => true, () => false);
}

async function copyIfPresent(from, to) {
  if (await exists(from)) await cp(from, to, { recursive: true });
}

if (!(await exists(path.join(standalone, "server.js")))) {
  console.error("prepare-standalone: .next/standalone/server.js is missing. Run `next build` first.");
  process.exit(1);
}
await copyIfPresent(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
await copyIfPresent(path.join(root, "public"), path.join(standalone, "public"));
// Next traces some source/test folders into the bundle; the running server never reads them.
for (const junk of ["src", "tests", "playwright-report", "test-results", ".claude"]) {
  await rm(path.join(standalone, junk), { recursive: true, force: true });
}
await rm(staged, { recursive: true, force: true });
await cp(standalone, staged, { recursive: true });
console.log("prepare-standalone: staged dist/standalone");
