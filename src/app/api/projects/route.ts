import { handleCreate, handleList } from "@/lib/api/projects-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleList(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleCreate(request);
}
