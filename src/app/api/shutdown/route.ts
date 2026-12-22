import { handleShutdown } from "@/lib/api/shutdown-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleShutdown(request);
}
