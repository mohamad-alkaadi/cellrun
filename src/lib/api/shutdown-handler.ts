import { checkLocalRequest } from "./guard-origin";

/** Delay that lets the HTTP response flush before the process exits. */
export const EXIT_DELAY_MS = 150;

function reply(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Default exit action: stop the process shortly after the response is sent. */
function exitSoon(): void {
  setTimeout(() => process.exit(0), EXIT_DELAY_MS).unref?.();
}

/**
 * Handles POST /api/shutdown. Only exists when the server was started by the `cellrun` CLI
 * (CELLRUN_CLI=1); otherwise it answers 404. Same Host/Origin/Fetch-Metadata/client-header guard as every API route.
 * @param request - Incoming fetch Request.
 * @param exit - Called after a successful, guarded request (injectable for tests).
 * @returns 404 outside the CLI, 403 when the guard fails, otherwise `{ ok: true }`.
 */
export function handleShutdown(request: Request, exit: () => void = exitSoon): Response {
  if (process.env.CELLRUN_CLI !== "1") return reply({ error: "Not found." }, 404);
  const denied = checkLocalRequest(request.headers);
  if (denied) return reply({ error: denied }, 403);
  exit();
  return reply({ ok: true }, 200);
}
