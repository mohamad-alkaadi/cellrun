import { rm } from "node:fs/promises";
import { E2E_WORKSPACE } from "../../playwright.config";

/** Starts every run with an empty temporary workspace (the server recreates the folder lazily). */
export default async function globalSetup(): Promise<void> {
  await rm(E2E_WORKSPACE, { recursive: true, force: true });
}
