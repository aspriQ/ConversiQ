import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as { notificationId?: string; markAll?: boolean };
  const db = getDb();
  const wsId = guard.workspaceId;

  for (const n of db.notifications) {
    if (n.workspaceId !== wsId) continue;
    if (body.markAll || n.id === body.notificationId) {
      n.isRead = true;
    }
  }

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
