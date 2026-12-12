import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { generateAIReply } from "@/lib/ai-engine";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type {
  ConversationChannel,
  ConversationPriority,
  ConversationStatus,
} from "@/types/conversiq";

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    contactId?: string;
    subject?: string;
    channel?: ConversationChannel;
    priority?: ConversationPriority;
    initialMessage?: string;
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const contact =
    db.contacts.find(
      (c) => c.id === body.contactId && c.workspaceId === wsId
    ) || db.contacts.find((c) => c.workspaceId === wsId);

  if (!contact) {
    return NextResponse.json(
      { error: "Create at least one contact first." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const convId = `conv_${crypto.randomUUID().slice(0, 8)}`;
  const text =
    body.initialMessage?.trim() ||
    "Hi! Could you share details on your Enterprise plan and SSO options?";

  const conv = {
    id: convId,
    workspaceId: wsId,
    contactId: contact.id,
    subject: body.subject?.trim() || "New Customer Inquiry",
    channel: body.channel || "widget",
    status: "open" as ConversationStatus,
    priority: body.priority || "normal",
    assignedTo: null,
    aiPaused: false,
    unreadCount: 1,
    lastMessagePreview: text,
    lastMessageAt: now,
    firstResponseSeconds: 4,
    resolutionSeconds: null,
    csatScore: null,
    tags: ["New"],
    createdAt: now,
  };

  db.conversations.unshift(conv);
  contact.totalConversations += 1;
  contact.lastInteractionAt = now;

  const customerMsg = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    workspaceId: wsId,
    conversationId: convId,
    senderType: "customer" as const,
    senderName: contact.fullName,
    body: text,
    isInternalNote: false,
    attachments: [],
    createdAt: now,
  };
  db.messages.push(customerMsg);

  const agent = db.aiAgents.find((a) => a.workspaceId === wsId);
  if (agent && agent.enabled) {
    const sources = db.knowledgeSources.filter((k) => k.workspaceId === wsId);
    const chunks = db.knowledgeChunks.filter((k) => k.workspaceId === wsId);
    const aiResult = await generateAIReply({
      query: text,
      history: [customerMsg],
      agent,
      sources,
      chunks,
    });

    const aiTime = new Date(Date.now() + 800).toISOString();
    db.messages.push({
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
      createdAt: aiTime,
    });

    conv.lastMessagePreview = aiResult.reply;
    conv.lastMessageAt = aiTime;
    if (aiResult.shouldHandover) {
      conv.status = "pending_human";
      conv.aiPaused = true;
      db.notifications.unshift({
        id: `not_${crypto.randomUUID().slice(0, 8)}`,
        workspaceId: wsId,
        type: "human_handover",
        title: "Human handover triggered",
        description: `${contact.fullName} requested human support in "${conv.subject}".`,
        conversationId: convId,
        isRead: false,
        createdAt: aiTime,
      });
    } else {
      conv.status = "ai_handled";
    }
  }

  persistDb(db);
  return NextResponse.json(
    {
      conversationId: convId,
      snapshot: getWorkspaceSnapshot(guard.user.id, wsId),
    },
    { status: 201 }
  );
}

export async function PATCH(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    conversationId: string;
    status?: ConversationStatus;
    assignedTo?: string | null;
    aiPaused?: boolean;
    priority?: ConversationPriority;
    tags?: string[];
    markRead?: boolean;
    handoverAction?: "escalate_human" | "take_over" | "return_to_ai";
  };

  const db = getDb();
  const wsId = guard.workspaceId;
  const conv = db.conversations.find(
    (c) => c.id === body.conversationId && c.workspaceId === wsId
  );
  if (!conv) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  const now = new Date().toISOString();

  if (body.markRead) conv.unreadCount = 0;
  if (body.priority) conv.priority = body.priority;
  if (body.tags) conv.tags = body.tags;

  if (body.assignedTo !== undefined && body.assignedTo !== conv.assignedTo) {
    conv.assignedTo = body.assignedTo;
    db.conversationAssignments.push({
      id: `asg_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      conversationId: conv.id,
      assignedTo: body.assignedTo,
      assignedBy: guard.user.id,
      createdAt: now,
    });
  }

  if (body.status) {
    conv.status = body.status;
    if (body.status === "resolved") {
      conv.resolutionSeconds =
        conv.resolutionSeconds ||
        Math.max(
          60,
          Math.round(
            (Date.now() - new Date(conv.createdAt).getTime()) / 1000
          )
        );
      conv.unreadCount = 0;
    }
  }

  if (body.aiPaused !== undefined) {
    conv.aiPaused = body.aiPaused;
  }

  if (body.handoverAction === "escalate_human") {
    conv.status = "pending_human";
    conv.aiPaused = true;
    db.messages.push({
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      conversationId: conv.id,
      senderType: "system",
      senderName: "Handover Router",
      body: `Conversation escalated to human support queue by ${guard.user.fullName}. AI responses paused.`,
      isInternalNote: false,
      attachments: [],
      metadata: { handoverTriggered: true },
      createdAt: now,
    });
    db.notifications.unshift({
      id: `not_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      type: "human_handover",
      title: "Conversation moved to human queue",
      description: `${conv.subject} requires human agent attention.`,
      conversationId: conv.id,
      isRead: false,
      createdAt: now,
    });
  } else if (body.handoverAction === "take_over") {
    conv.status = "open";
    conv.aiPaused = true;
    conv.assignedTo = guard.user.id;
    conv.unreadCount = 0;
    db.messages.push({
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      conversationId: conv.id,
      senderType: "system",
      senderName: "Handover Router",
      body: `${guard.user.fullName} took over this conversation. AI responses are paused while human support is active.`,
      isInternalNote: false,
      attachments: [],
      createdAt: now,
    });
  } else if (body.handoverAction === "return_to_ai") {
    conv.status = "ai_handled";
    conv.aiPaused = false;
    db.messages.push({
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      conversationId: conv.id,
      senderType: "system",
      senderName: "Handover Router",
      body: `${guard.user.fullName} returned this conversation to AI Agent handling.`,
      isInternalNote: false,
      attachments: [],
      createdAt: now,
    });
  }

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
