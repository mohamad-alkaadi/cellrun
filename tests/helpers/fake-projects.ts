import { vi } from "vitest";
import type { Notebook } from "@/lib/notebook/types";

/** In-memory stand-in for /api/projects used by component tests. */
export interface FakeServer {
  revision: number;
  title: string;
  notebook: Notebook;
  calls: { method: string; url: string; body: any }[];
  failWith: { status: number; body: Record<string, unknown> } | null;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Installs a fetch mock that behaves like the projects API (PUT, GET, POST) and records every call. */
export function installFakeProjects(id: string, notebook: Notebook, title = "My notebook"): FakeServer {
  const server: FakeServer = { revision: 1, title, notebook, calls: [], failWith: null };
  const meta = () => ({ id, title: server.title, language: server.notebook.language, cellCount: server.notebook.cells.length, revision: server.revision, updatedAt: "2026-01-01T00:00:00.000Z" });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(init.body as string) : null;
    server.calls.push({ method: init?.method ?? "GET", url, body });
    if (server.failWith && init?.method === "PUT") return json(server.failWith.body, server.failWith.status);
    if (init?.method === "PUT") {
      server.revision += 1;
      server.notebook = body.notebook;
      if (body.title) server.title = body.title;
      return json({ project: meta() });
    }
    if (init?.method === "POST") return json({ project: { ...meta(), id: "nb-22222222-2222-2222-2222-222222222222", title: body.title } }, 201);
    return json({ project: meta(), notebook: server.notebook });
  }));
  return server;
}
