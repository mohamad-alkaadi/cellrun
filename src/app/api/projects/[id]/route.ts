import { handleDelete, handleGet, handleRename, handleSave } from "@/lib/api/projects-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  return handleGet(request, (await params).id);
}

export async function PUT(request: Request, { params }: Context): Promise<Response> {
  return handleSave(request, (await params).id);
}

export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  return handleRename(request, (await params).id);
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  return handleDelete(request, (await params).id);
}
