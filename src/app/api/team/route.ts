import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { hashPassword } from "@/lib/auth";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { UserRole } from "@/types/conversiq";

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    fullName: string;
    email: string;
    role: UserRole;
    jobTitle?: string;
  };

  const fullName = body.fullName?.trim();
  const email = body.email?.trim().toLowerCase();
  if (!fullName || !email) {
    return NextResponse.json(
      { error: "Full name and email are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const wsId = guard.workspaceId;
  if (
    db.workspaceMembers.some(
      (m) => m.workspaceId === wsId && m.email.toLowerCase() === email
    )
  ) {
    return NextResponse.json(
      { error: "This team member is already in the workspace." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  let user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    user = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      email,
      passwordHash: hashPassword("TempPass123!"),
      fullName,
      jobTitle: body.jobTitle?.trim() || "Support Specialist",
      createdAt: now,
    };
    db.users.push(user);
  }

  db.workspaceMembers.push({
    id: `mem_${crypto.randomUUID().slice(0, 8)}`,
    workspaceId: wsId,
    userId: user.id,
    fullName,
    email,
    jobTitle: body.jobTitle?.trim() || "Support Specialist",
    role: body.role || "Agent",
    status: "invited",
    createdAt: now,
  });

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId), {
    status: 201,
  });
}

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    memberId: string;
    role?: UserRole;
    status?: "active" | "invited" | "offline";
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const member = db.workspaceMembers.find(
    (m) => m.id === body.memberId && m.workspaceId === wsId
  );
  if (!member) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  if (body.role) member.role = body.role;
  if (body.status) member.status = body.status;

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}

export async function DELETE(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const { searchParams } = new URL(req.url);
  const memberId = searchParams.get("memberId");
  const db = getDb();
  const wsId = guard.workspaceId;

  const target = db.workspaceMembers.find(
    (m) => m.id === memberId && m.workspaceId === wsId
  );
  if (!target) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }
  if (target.userId === guard.user.id) {
    return NextResponse.json(
      { error: "You cannot remove yourself from the workspace." },
      { status: 400 }
    );
  }

  db.workspaceMembers = db.workspaceMembers.filter((m) => m.id !== memberId);
  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
