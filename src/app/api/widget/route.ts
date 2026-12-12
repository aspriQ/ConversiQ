import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { generateAIReply } from "@/lib/ai-engine";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { Message } from "@/types/conversiq";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");
  const db = getDb();
  const ws =
    db.workspaces.find((w) => w.id === workspaceId) || db.workspaces[0];
  const widget = db.widgetConfigs.find((w) => w.workspaceId === ws.id);
  const agent = db.aiAgents.find((a) => a.workspaceId === ws.id);

  return NextResponse.json({
    workspaceId: ws.id,
    workspaceName: ws.name,
    widget,
    agentName: agent?.name || "Aria AI",
    agentAvatarColor: agent?.avatarColor || "#4F46E5",
  });
}

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    primaryColor?: string;
    chatbotName?: string;
    welcomeMessage?: string;
    greeting?: string;
    position?: "bottom-left" | "bottom-right";
    isOnline?: boolean;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const widget = db.widgetConfigs.find((w) => w.workspaceId === wsId);
  if (!widget) {
    return NextResponse.json(
      { error: "Widget config not found." },
      { status: 404 }
    );
  }

  if (body.primaryColor !== undefined) widget.primaryColor = body.primaryColor;
  if (body.chatbotName !== undefined)
    widget.chatbotName = body.chatbotName.trim() || widget.chatbotName;
  if (body.welcomeMessage !== undefined)
    widget.welcomeMessage = body.welcomeMessage;
  if (body.greeting !== undefined) widget.greeting = body.greeting;
  if (body.position !== undefined) widget.position = body.position;
  if (body.isOnline !== undefined) widget.isOnline = body.isOnline;
  widget.updatedAt = new Date().toISOString();

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    message: string;
    history?: Array<{ role: "user" | "assistant"; text: string }>;
    createInboxThread?: boolean;
  };

  if (!body.message?.trim()) {
    return NextResponse.json(
      { error: "Message is required." },
      { status: 400 }
    );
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
    id: `wdg_hist_${idx}`,
    workspaceId: wsId,
    conversationId: "widget_preview",
    senderType: item.role === "user" ? "customer" : "ai",
    senderName: item.role === "user" ? "Visitor" : agent.name,
    body: item.text,
    isInternalNote: false,
    attachments: [],
    createdAt: new Date().toISOString(),
  }));

  const aiResult = await generateAIReply({
    query: body.message.trim(),
    history: historyMsgs,
    agent,
    sources,
    chunks,
  });

  if (body.createInboxThread) {
    const contact = db.contacts.find((c) => c.workspaceId === wsId);
    if (contact) {
      const now = new Date().toISOString();
      const convId = `conv_${crypto.randomUUID().slice(0, 8)}`;
      db.conversations.unshift({
        id: convId,
        workspaceId: wsId,
        contactId: contact.id,
        subject: `Widget Chat: ${body.message.slice(0, 38)}`,
        channel: "widget",
        status: aiResult.shouldHandover ? "pending_human" : "ai_handled",
        priority: aiResult.shouldHandover ? "high" : "normal",
        assignedTo: null,
        aiPaused: aiResult.shouldHandover,
        unreadCount: aiResult.shouldHandover ? 1 : 0,
        lastMessagePreview: aiResult.reply,
        lastMessageAt: now,
        firstResponseSeconds: 3,
        resolutionSeconds: null,
        csatScore: null,
        tags: ["Widget"],
        createdAt: now,
      });
      db.messages.push(
        {
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          workspaceId: wsId,
          conversationId: convId,
          senderType: "customer",
          senderName: contact.fullName,
          body: body.message.trim(),
          isInternalNote: false,
          attachments: [],
          createdAt: now,
        },
        {
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          workspaceId: wsId,
          conversationId: convId,
          senderType: "ai",
          senderName: agent.name,
          body: aiResult.reply,
          isInternalNote: false,
          attachments: [],
          metadata: {
            confidence: aiResult.confidence,
            sourcesUsed: aiResult.sourcesUsed,
            handoverTriggered: aiResult.shouldHandover,
            mode: aiResult.mode,
          },
          createdAt: new Date(Date.now() + 400).toISOString(),
        }
      );
      persistDb(db);
    }
  }

  return NextResponse.json({
    ...aiResult,
    snapshot: getWorkspaceSnapshot(guard.user.id, wsId),
  });
}
