import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { generateAIReply } from "@/lib/ai-engine";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getDb, getWorkspaceSnapshot, persistDb } from "@/lib/store";
import type { MessageAttachment } from "@/types/conversiq";

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    conversationId: string;
    body: string;
    senderType?: "agent" | "customer";
    isInternalNote?: boolean;
    attachments?: MessageAttachment[];
  };

  const text = body.body?.trim() || "";
  if (!text && (!body.attachments || body.attachments.length === 0)) {
    return NextResponse.json(
      { error: "Message content cannot be empty." },
      { status: 400 }
    );
  }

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

  const contact = db.contacts.find((c) => c.id === conv.contactId);
  const now = new Date().toISOString();
  const isInternalNote = Boolean(body.isInternalNote);
  const senderType = body.senderType || "agent";

  const newMessage = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    workspaceId: wsId,
    conversationId: conv.id,
    senderType,
    senderId: senderType === "agent" ? guard.user.id : null,
    senderName:
      senderType === "customer"
        ? contact?.fullName || "Customer"
        : guard.user.fullName,
    body: text,
    isInternalNote,
    attachments: body.attachments || [],
    createdAt: now,
  };

  db.messages.push(newMessage);

  if (!isInternalNote) {
    conv.lastMessagePreview =
      text || `Sent attachment: ${body.attachments?.[0]?.name || "File"}`;
    conv.lastMessageAt = now;

    if (senderType === "agent") {
      // Agent replying automatically pauses AI unless resolved
      conv.aiPaused = true;
      if (conv.status === "pending_human" || conv.status === "ai_handled") {
        conv.status = "open";
      }
      if (!conv.assignedTo) conv.assignedTo = guard.user.id;
      conv.unreadCount = 0;
    } else if (senderType === "customer") {
      conv.unreadCount += 1;
      if (contact) contact.lastInteractionAt = now;
      if (conv.status === "resolved") conv.status = "open";

      // Trigger AI if enabled and not paused for human takeover
      const agent = db.aiAgents.find((a) => a.workspaceId === wsId);
      if (agent && agent.enabled && !conv.aiPaused) {
        const history = db.messages.filter(
          (m) => m.conversationId === conv.id && !m.isInternalNote
        );
        const sources = db.knowledgeSources.filter(
          (k) => k.workspaceId === wsId
        );
        const chunks = db.knowledgeChunks.filter(
          (k) => k.workspaceId === wsId
        );

        const aiResult = await generateAIReply({
          query: text,
          history,
          agent,
          sources,
          chunks,
        });

        const aiTime = new Date(Date.now() + 500).toISOString();
        db.messages.push({
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          workspaceId: wsId,
          conversationId: conv.id,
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
          db.messages.push({
            id: `msg_${crypto.randomUUID().slice(0, 8)}`,
            workspaceId: wsId,
            conversationId: conv.id,
            senderType: "system",
            senderName: "Handover Router",
            body: "AI could not verify an answer or customer requested a human. Moved to Human Support Queue.",
            isInternalNote: false,
            attachments: [],
            metadata: { handoverTriggered: true },
            createdAt: new Date(Date.now() + 700).toISOString(),
          });
          db.notifications.unshift({
            id: `not_${crypto.randomUUID().slice(0, 8)}`,
            workspaceId: wsId,
            type: "human_handover",
            title: "Human handover triggered",
            description: `${contact?.fullName || "Customer"} needs human support in "${conv.subject}".`,
            conversationId: conv.id,
            isRead: false,
            createdAt: aiTime,
          });
        } else {
          conv.status = "ai_handled";
        }
      }
    }
  }

  persistDb(db);
  return NextResponse.json(getWorkspaceSnapshot(guard.user.id, wsId));
}
