import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import {
  getSessionCookieConfig,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";

export async function GET() {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const snapshot = getWorkspaceSnapshot(guard.user.id, guard.workspaceId);
  if (!snapshot) {
    return NextResponse.json(
      { error: "Workspace snapshot unavailable" },
      { status: 404 }
    );
  }
  return NextResponse.json(snapshot);
}

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as { workspaceId?: string };
  const db = getDb();

  const isMember = db.workspaceMembers.some(
    (m) =>
      m.userId === guard.user.id && m.workspaceId === body.workspaceId
  );
  if (!body.workspaceId || !isMember) {
    return NextResponse.json(
      { error: "Workspace access denied." },
      { status: 403 }
    );
  }

  const snapshot = getWorkspaceSnapshot(guard.user.id, body.workspaceId);
  const token = signSessionToken({
    userId: guard.user.id,
    activeWorkspaceId: body.workspaceId,
  });

  const res = NextResponse.json(snapshot);
  res.cookies.set(getSessionCookieConfig(token));
  return res;
}

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    name?: string;
    businessEmail?: string;
    websiteUrl?: string;
    timezone?: string;
    logoUrl?: string;
    notificationPrefs?: {
      newConversation: boolean;
      unassignedAlert: boolean;
      humanHandover: boolean;
      soundEnabled: boolean;
    };
    passwordUpdate?: {
      currentPassword: string;
      newPassword: string;
    };
  };

  const db = getDb();
  const ws = db.workspaces.find((w) => w.id === guard.workspaceId);
  if (!ws) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  if (body.passwordUpdate) {
    const user = db.users.find((u) => u.id === guard.user.id);
    if (
      !user ||
      !verifyPassword(body.passwordUpdate.currentPassword, user.passwordHash)
    ) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }
    if (body.passwordUpdate.newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }
    user.passwordHash = hashPassword(body.passwordUpdate.newPassword);
  }

  if (body.name !== undefined) ws.name = body.name.trim() || ws.name;
  if (body.businessEmail !== undefined)
    ws.businessEmail = body.businessEmail.trim() || ws.businessEmail;
  if (body.websiteUrl !== undefined) ws.websiteUrl = body.websiteUrl.trim();
  if (body.timezone !== undefined) ws.timezone = body.timezone;
  if (body.logoUrl !== undefined) ws.logoUrl = body.logoUrl;
  if (body.notificationPrefs) {
    ws.notificationPrefs = {
      ...ws.notificationPrefs,
      ...body.notificationPrefs,
    };
  }

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, guard.workspaceId));
}
