import { CLIENT_HEADER } from "./limits";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/** Hostnames allowed to call the API: local ones plus CELLRUN_ALLOWED_HOSTS (server-only, comma-separated). */
function allowedHosts(): Set<string> {
  const extra = (process.env.CELLRUN_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase());
  return new Set([...LOCAL_HOSTS, ...extra.filter(Boolean)]);
}

function hostnameOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value.includes("://") ? value : `http://${value}`).hostname;
  } catch {
    return null;
  }
}

function authorityOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value.includes("://") ? value : `http://${value}`).host.toLowerCase();
  } catch {
    return null;
  }
}

/** A browser Origin is same-origin only when its host *and port* equal the request Host (ephemeral ports included). */
function sameAuthority(origin: string, host: string | null): boolean {
  const originHost = authorityOf(origin);
  return originHost !== null && originHost === authorityOf(host);
}

function isLocal(hostname: string | null): boolean {
  return hostname !== null && allowedHosts().has(hostname);
}

/** Host, Origin, Fetch-Metadata and client-header checks shared by every API route. */
function checkOrigin(headers: Headers): string | null {
  if (!isLocal(hostnameOf(headers.get("host")))) return "Host not allowed.";
  const origin = headers.get("origin");
  if (origin && !isLocal(hostnameOf(origin))) return "Origin not allowed.";
  if (origin && !sameAuthority(origin, headers.get("host"))) return "Origin does not match Host.";
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return "Cross-site requests are not allowed.";
  return null;
}

/**
 * Ensures a request comes from a page served by this app only (local hosts by default;
 * deployments must opt in explicitly via CELLRUN_ALLOWED_HOSTS).
 * Checks Host (anti DNS-rebinding), Origin, Fetch-Metadata, content type and
 * the custom client header.
 * @param headers - Request headers.
 * @returns A short reason when the request must be rejected, otherwise null.
 */
export function checkLocalRequest(headers: Headers): string | null {
  const denied = checkOrigin(headers);
  if (denied) return denied;
  if (!headers.get("content-type")?.startsWith("application/json")) return "Content-Type must be JSON.";
  if (headers.get(CLIENT_HEADER) !== "1") return "Missing client header.";
  return null;
}

/**
 * Same guard for body-less GET routes: no content type, but the client header is still required.
 * @param headers - Request headers.
 * @returns A short reason when the request must be rejected, otherwise null.
 */
export function checkLocalGet(headers: Headers): string | null {
  const denied = checkOrigin(headers);
  if (denied) return denied;
  return headers.get(CLIENT_HEADER) === "1" ? null : "Missing client header.";
}

/**
 * Host-only check for server-rendered pages (blocks DNS-rebinding reads of notebook titles and source).
 * @param headers - Request headers.
 * @returns A short reason when the page must not render data, otherwise null.
 */
export function checkLocalHost(headers: Headers): string | null {
  return isLocal(hostnameOf(headers.get("host"))) ? null : "Host not allowed.";
}
