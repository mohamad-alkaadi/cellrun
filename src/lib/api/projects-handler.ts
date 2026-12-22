import { MAX_NOTEBOOK_BYTES } from "../notebook/io";
import { STATUS, StorageError, toStorageError } from "../storage/errors";
import { createProject, deleteProject, listProjects, loadProject, renameProject, saveProject } from "../storage/store";
import { checkLocalGet, checkLocalRequest } from "./guard-origin";
import { parseCreateBody, parseRenameBody, parseSaveBody, type Parsed } from "./projects-validate";
import { scrubPaths } from "./scrub";

const MAX_BODY = MAX_NOTEBOOK_BYTES + 10_000;

function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function failure(status: number, error: string, extra: Record<string, unknown> = {}): Response {
  return reply({ error: scrubPaths(error), ...extra }, status);
}

function storageFailure(error: unknown): Response {
  const e = toStorageError(error);
  return failure(STATUS[e.code], e.message, { code: e.code, ...(e.detail ?? {}) });
}

async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) throw new StorageError("too_large");
  const text = await request.text();
  if (text.length > MAX_BODY) throw new StorageError("too_large");
  try {
    return JSON.parse(text);
  } catch {
    throw new StorageError("invalid", "Invalid JSON.");
  }
}

/** Runs a guarded handler: origin check, optional JSON body, validation, then the storage job. */
async function guarded<T>(
  request: Request,
  parse: ((body: unknown) => Parsed<T>) | null,
  job: (input: T) => Promise<Response>,
): Promise<Response> {
  const denied = parse ? checkLocalRequest(request.headers) : checkLocalGet(request.headers);
  if (denied) return failure(403, denied);
  try {
    if (!parse) return await job(undefined as T);
    const parsed = parse(await readJson(request));
    return parsed.ok ? await job(parsed.value) : failure(400, parsed.error, { code: "invalid" });
  } catch (error) {
    return storageFailure(error);
  }
}

/**
 * GET /api/projects: metadata of saved notebooks, newest first.
 * @param request - Incoming request.
 * @returns JSON `{ projects, skipped }`.
 */
export function handleList(request: Request): Promise<Response> {
  return guarded(request, null, async () => reply(await listProjects()));
}

/**
 * POST /api/projects: create an empty notebook or import a validated one.
 * @param request - Incoming request.
 * @returns 201 with `{ project }`.
 */
export function handleCreate(request: Request): Promise<Response> {
  return guarded(request, parseCreateBody, async (input) => {
    const { meta } = await createProject(input.title, input.notebook);
    return reply({ project: meta }, 201);
  });
}

/**
 * GET /api/projects/[id]: full notebook plus metadata.
 * @param request - Incoming request.
 * @param id - Untrusted notebook id from the URL.
 * @returns JSON `{ project, notebook }`.
 */
export function handleGet(request: Request, id: string): Promise<Response> {
  return guarded(request, null, async () => {
    const { meta, notebook } = await loadProject(id);
    return reply({ project: meta, notebook });
  });
}

/**
 * PUT /api/projects/[id]: atomic save with the optimistic revision check.
 * @param request - Incoming request.
 * @param id - Untrusted notebook id from the URL.
 * @returns JSON `{ project }`, or 409 with the disk revision.
 */
export function handleSave(request: Request, id: string): Promise<Response> {
  return guarded(request, parseSaveBody, async (input) => {
    const { meta } = await saveProject(id, input.notebook, input, input.title);
    return reply({ project: meta });
  });
}

/**
 * PATCH /api/projects/[id]: rename with the optimistic revision check.
 * @param request - Incoming request.
 * @param id - Untrusted notebook id from the URL.
 * @returns JSON `{ project }`, or 409 with the disk revision.
 */
export function handleRename(request: Request, id: string): Promise<Response> {
  return guarded(request, parseRenameBody, async (input) => {
    const { meta } = await renameProject(id, input.title, input);
    return reply({ project: meta });
  });
}

/**
 * DELETE /api/projects/[id]: removes the notebook file.
 * @param request - Incoming request.
 * @param id - Untrusted notebook id from the URL.
 * @returns JSON `{ ok: true }`.
 */
export function handleDelete(request: Request, id: string): Promise<Response> {
  return guarded(request, null, async () => {
    await deleteProject(id);
    return reply({ ok: true });
  });
}
