import { NextResponse } from "next/server";
import { generateAIReply } from "@/lib/ai-engine";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { Message, ResponseTone } from "@/types/conversiq";

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    name?: string;
    avatarColor?: string;
    welcomeMessage?: string;
    systemInstructions?: string;
    responseTone?: ResponseTone;
    supportedLanguages?: string[];
    enabled?: boolean;
    handoverEnabled?: boolean;
    confidenceThreshold?: number;
    handoverMessage?: string;
    businessInfo?: string;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const agent = db.aiAgents.find((a) => a.workspaceId === wsId);
  if (!agent) {
    return NextResponse.json({ error: "AI agent not found." }, { status: 404 });
  }

  if (body.name !== undefined) agent.name = body.name.trim() || agent.name;
  if (body.avatarColor !== undefined) agent.avatarColor = body.avatarColor;
  if (body.welcomeMessage !== undefined)
    agent.welcomeMessage = body.welcomeMessage;
  if (body.systemInstructions !== undefined)
    agent.systemInstructions = body.systemInstructions;
  if (body.responseTone !== undefined) agent.responseTone = body.responseTone;
  if (body.supportedLanguages !== undefined)
    agent.supportedLanguages = body.supportedLanguages;
  if (body.enabled !== undefined) agent.enabled = body.enabled;
  if (body.handoverEnabled !== undefined)
    agent.handoverEnabled = body.handoverEnabled;
  if (body.confidenceThreshold !== undefined)
    agent.confidenceThreshold = body.confidenceThreshold;
  if (body.handoverMessage !== undefined)
    agent.handoverMessage = body.handoverMessage;
  if (body.businessInfo !== undefined) agent.businessInfo = body.businessInfo;
  agent.updatedAt = new Date().toISOString();

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    query: string;
    history?: Array<{ role: "user" | "assistant"; text: string }>;
  };

  if (!body.query?.trim()) {
    return NextResponse.json({ error: "Query is required." }, { status: 400 });
  }

  const db = getDb();
  const wsId = guard.workspaceId;
  const agent = db.aiAgents.find((a) => a.workspaceId === wsId);
  if (!agent) {
    return NextResponse.json({ error: "AI agent not found." }, { status: 404 });
  }

  const sources = db.knowledgeSources.filter((k) => k.workspaceId === wsId);
  const chunks = db.knowledgeChunks.filter((k) => k.workspaceId === wsId);
  const historyMsgs: Message[] = (body.history || []).map((item, idx) => ({
    id: `preview_${idx}`,
    workspaceId: wsId,
    conversationId: "preview",
    senderType: item.role === "user" ? "customer" : "ai",
    senderName: item.role === "user" ? "Tester" : agent.name,
    body: item.text,
    isInternalNote: false,
    attachments: [],
    createdAt: new Date().toISOString(),
  }));

  const result = await generateAIReply({
    query: body.query.trim(),
    history: historyMsgs,
    agent,
    sources,
    chunks,
  });

  return NextResponse.json(result);
}
