import * as fs from "node:fs/promises";

/** Thin mutable wrapper over node:fs/promises so tests can inject failures (EBUSY, ENOSPC, ...). */
export const fsOps = {
  mkdir: fs.mkdir,
  lstat: fs.lstat,
  open: fs.open,
  rename: fs.rename,
  rm: fs.rm,
  readdir: fs.readdir,
  readFile: fs.readFile,
};
