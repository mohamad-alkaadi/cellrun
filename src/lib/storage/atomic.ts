import { randomBytes } from "node:crypto";
import path from "node:path";
import { fsOps } from "./fs-ops";

const RETRY_CODES = new Set(["EBUSY", "EPERM", "EACCES"]);
const MAX_ATTEMPTS = 6;
/** Temp files older than this are leftovers of a crashed write and may be removed. */
export const STALE_TMP_MS = 60_000;
const TMP_RE = /^\.nb-[0-9a-f-]+\.[0-9a-f]{16}\.tmp$/;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Rename with a short backoff for Windows antivirus / sync-client locks (EBUSY, EPERM, EACCES). */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fsOps.rename(from, to);
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      if (!RETRY_CODES.has(code) || attempt >= MAX_ATTEMPTS) throw error;
      await sleep(15 * attempt);
    }
  }
}

async function writeAndSync(file: string, text: string): Promise<void> {
  const mode = process.platform === "win32" ? undefined : 0o600;
  const handle = await fsOps.open(file, "wx", mode);
  try {
    await handle.writeFile(text, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
}

async function syncDirectory(dir: string): Promise<void> {
  if (process.platform === "win32") return;
  const handle = await fsOps.open(dir, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

/**
 * Writes a file atomically: unique temp file in the same directory, fsync, rename over the target,
 * then fsync of the directory (POSIX). On any failure the temp file is removed and the old file is untouched.
 * @param target - Absolute destination path.
 * @param text - Full file contents.
 */
export async function atomicWriteFile(target: string, text: string): Promise<void> {
  const tmp = path.join(path.dirname(target), `.${path.basename(target).split(".")[0]}.${randomBytes(8).toString("hex")}.tmp`);
  try {
    await writeAndSync(tmp, text);
    await renameWithRetry(tmp, target);
  } catch (error) {
    await fsOps.rm(tmp, { force: true }).catch(() => undefined);
    throw error;
  }
  await syncDirectory(path.dirname(target)).catch(() => undefined);
}

/**
 * Removes leftover `.tmp` files older than the threshold; never throws.
 * @param root - Workspace root.
 * @param now - Current time in ms (injectable for tests).
 */
export async function sweepStaleTmp(root: string, now: number = Date.now()): Promise<void> {
  const names = await fsOps.readdir(root).catch(() => [] as string[]);
  for (const name of names.filter((n) => TMP_RE.test(n))) {
    const file = path.join(root, name);
    const info = await fsOps.lstat(file).catch(() => null);
    if (info?.isFile() && now - info.mtimeMs > STALE_TMP_MS) await fsOps.rm(file, { force: true }).catch(() => undefined);
  }
}
