import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    id: string;
    connected?: boolean;
    config?: Record<string, string>;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const item = db.integrations.find(
    (i) => i.id === body.id && i.workspaceId === wsId
  );
  if (!item) {
    return NextResponse.json(
      { error: "Integration not found." },
      { status: 404 }
    );
  }

  if (body.connected !== undefined) item.connected = body.connected;
  if (body.config) item.config = { ...item.config, ...body.config };
  item.updatedAt = new Date().toISOString();

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
