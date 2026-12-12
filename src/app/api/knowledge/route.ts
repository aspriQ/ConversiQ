import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { chunkText } from "@/lib/seed-data";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { KnowledgeSourceType } from "@/types/conversiq";

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    title?: string;
    sourceType: KnowledgeSourceType;
    category?: string;
    sourceUrl?: string;
    fileName?: string;
    content?: string;
    question?: string;
    answer?: string;
  };

  const combinedText = [body.title, body.question, body.answer, body.content]
    .filter(Boolean)
    .join("\n\n")
    .trim();

  if (!combinedText) {
    return NextResponse.json(
      { error: "Knowledge entry content is required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const wsId = guard.workspaceId;
  const now = new Date().toISOString();
  const id = `ks_${crypto.randomUUID().slice(0, 8)}`;

  const resolvedTitle =
    body.title?.trim() ||
    body.question?.trim() ||
    body.fileName?.trim() ||
    body.sourceUrl?.trim() ||
    "Untitled Knowledge Source";

  const source = {
    id,
    workspaceId: wsId,
    title: resolvedTitle,
    sourceType: body.sourceType || "manual",
    category: body.category?.trim() || "General",
    sourceUrl: body.sourceUrl?.trim(),
    fileName: body.fileName?.trim(),
    content: body.content?.trim() || body.answer?.trim() || combinedText,
    question: body.question?.trim(),
    answer: body.answer?.trim(),
    status: "indexed" as const,
    createdAt: now,
    updatedAt: now,
  };

  db.knowledgeSources.unshift(source);
  const newChunks = chunkText(wsId, id, combinedText);
  db.knowledgeChunks.push(...newChunks);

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
    title?: string;
    category?: string;
    content?: string;
    question?: string;
    answer?: string;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const source = db.knowledgeSources.find(
    (k) => k.id === body.id && k.workspaceId === wsId
  );
  if (!source) {
    return NextResponse.json(
      { error: "Knowledge source not found." },
      { status: 404 }
    );
  }

  if (body.title !== undefined) source.title = body.title.trim() || source.title;
  if (body.category !== undefined)
    source.category = body.category.trim() || source.category;
  if (body.content !== undefined) source.content = body.content.trim();
  if (body.question !== undefined) source.question = body.question.trim();
  if (body.answer !== undefined) source.answer = body.answer.trim();
  source.updatedAt = new Date().toISOString();

  // Rebuild chunks for this source
  db.knowledgeChunks = db.knowledgeChunks.filter((c) => c.sourceId !== source.id);
  const combined = [source.title, source.question, source.answer, source.content]
    .filter(Boolean)
    .join("\n\n");
  db.knowledgeChunks.push(...chunkText(wsId, source.id, combined));

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}

export async function DELETE(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing source id." }, { status: 400 });
  }

  const db = getDb();
  const wsId = guard.workspaceId;
  const before = db.knowledgeSources.length;
  db.knowledgeSources = db.knowledgeSources.filter(
    (k) => !(k.id === id && k.workspaceId === wsId)
  );
  if (db.knowledgeSources.length === before) {
    return NextResponse.json(
      { error: "Knowledge source not found." },
      { status: 404 }
    );
  }
  db.knowledgeChunks = db.knowledgeChunks.filter((c) => c.sourceId !== id);

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
