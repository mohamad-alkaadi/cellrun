import { CLIENT_HEADER } from "./limits";

/**
 * Asks the local CellRun server (started by the CLI) to exit.
 * @returns True when the server accepted the request.
 */
export async function requestShutdown(): Promise<boolean> {
  try {
    const response = await fetch("/api/shutdown", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", [CLIENT_HEADER]: "1" },
      body: "{}",
    });
    return response.ok;
  } catch {
    return false;
  }
}
