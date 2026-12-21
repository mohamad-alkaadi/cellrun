import { getLanguageAvailability } from "../runners/availability";
import { checkLocalGet } from "./guard-origin";

/** Minimum gap between forced re-probes; extra refreshes reuse the cached result. */
export const REFRESH_COOLDOWN_MS = 2000;
let lastRefreshAt = 0;

function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Allows a forced refresh only when the cooldown has elapsed (no user-controlled values). */
function takeRefreshSlot(now: number): boolean {
  if (now - lastRefreshAt < REFRESH_COOLDOWN_MS) return false;
  lastRefreshAt = now;
  return true;
}

/** Test helper: forgets the last refresh time. */
export function resetRefreshCooldown(): void {
  lastRefreshAt = 0;
}

/**
 * Handles GET /api/toolchains: guard, probe, return path-free availability.
 * @param request - Incoming fetch Request; `?refresh=1` asks for a fresh probe.
 * @returns JSON `{ languages }` or a generic error.
 */
export async function handleToolchains(request: Request): Promise<Response> {
  const denied = checkLocalGet(request.headers);
  if (denied) return reply({ error: denied }, 403);
  const wantsRefresh = new URL(request.url).searchParams.get("refresh") === "1";
  try {
    const languages = await getLanguageAvailability({ refresh: wantsRefresh && takeRefreshSlot(Date.now()) });
    return reply({ languages });
  } catch {
    return reply({ error: "Toolchain check failed." }, 500);
  }
}
