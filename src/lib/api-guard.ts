import { NextResponse } from "next/server";
import { getSessionFromCookies } from "./auth";
import { getDb } from "./store";

export async function requireWorkspaceSession() {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const db = getDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return {
      error: NextResponse.json({ error: "Session user not found" }, { status: 401 }),
    };
  }

  const membership = db.workspaceMembers.find(
    (m) => m.userId === user.id && m.workspaceId === session.activeWorkspaceId
  );

  const fallbackMembership =
    membership || db.workspaceMembers.find((m) => m.userId === user.id);

  if (!fallbackMembership) {
    return {
      error: NextResponse.json(
        { error: "No workspace membership found" },
        { status: 403 }
      ),
    };
  }

  return {
    user,
    workspaceId: fallbackMembership.workspaceId,
    role: fallbackMembership.role,
  };
}
