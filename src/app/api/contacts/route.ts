import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { ContactStatus } from "@/types/conversiq";

const PALETTE = ["#4F46E5", "#1E1F23", "#6366F1", "#0F766E", "#7C3AED"];

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    fullName: string;
    email: string;
    phone?: string;
    company?: string;
    status?: ContactStatus;
    tags?: string[];
    notes?: string;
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
    db.contacts.some(
      (c) => c.workspaceId === wsId && c.email.toLowerCase() === email
    )
  ) {
    return NextResponse.json(
      { error: "A contact with this email already exists in this workspace." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  db.contacts.unshift({
    id: `cnt_${crypto.randomUUID().slice(0, 8)}`,
    workspaceId: wsId,
    fullName,
    email,
    phone: body.phone?.trim() || "+1 (555) 010-0000",
    company: body.company?.trim() || "Independent",
    avatarColor: PALETTE[db.contacts.length % PALETTE.length],
    status: body.status || "Active",
    tags: body.tags || [],
    notes: body.notes?.trim() || "",
    totalConversations: 0,
    lastInteractionAt: now,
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
    id: string;
    fullName?: string;
    email?: string;
    phone?: string;
    company?: string;
    status?: ContactStatus;
    tags?: string[];
    notes?: string;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const contact = db.contacts.find(
    (c) => c.id === body.id && c.workspaceId === wsId
  );
  if (!contact) {
    return NextResponse.json({ error: "Contact not found." }, { status: 404 });
  }

  if (body.fullName !== undefined)
    contact.fullName = body.fullName.trim() || contact.fullName;
  if (body.email !== undefined)
    contact.email = body.email.trim().toLowerCase() || contact.email;
  if (body.phone !== undefined) contact.phone = body.phone.trim();
  if (body.company !== undefined) contact.company = body.company.trim();
  if (body.status !== undefined) contact.status = body.status;
  if (body.tags !== undefined) contact.tags = body.tags;
  if (body.notes !== undefined) contact.notes = body.notes;

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}

export async function DELETE(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing contact id." }, { status: 400 });
  }

  const db = getDb();
  const wsId = guard.workspaceId;
  const before = db.contacts.length;
  db.contacts = db.contacts.filter(
    (c) => !(c.id === id && c.workspaceId === wsId)
  );
  if (db.contacts.length === before) {
    return NextResponse.json({ error: "Contact not found." }, { status: 404 });
  }

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
