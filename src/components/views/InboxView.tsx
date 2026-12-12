"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  FileText,
  Hand,
  Inbox,
  Lock,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  Smile,
  Sparkles,
  Tag,
  UserCheck,
  UserPlus,
  X,
  AlertCircle,
} from "lucide-react";
import { Avatar, StatusPill } from "@/components/ui/primitives";
import { cn, formatRelativeTime, formatShortTime } from "@/lib/utils";
import type {
  ConversationPriority,
  MessageAttachment,
  WorkspaceSnapshot,
} from "@/types/conversiq";

type InboxFilter =
  | "all"
  | "unassigned"
  | "mine"
  | "ai_handled"
  | "open"
  | "pending_human"
  | "resolved";

const EMOJIS = ["👋", "✅", "🙏", "🚀", "💡", "📄", "👍", "✨"];

export function InboxView({
  snapshot,
  selectedConversationId,
  onSelectConversation,
  onSnapshotUpdate,
  onOpenNewModal,
}: {
  snapshot: WorkspaceSnapshot;
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
  onOpenNewModal: () => void;
}) {
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [search, setSearch] = useState("");
  const [composerText, setComposerText] = useState("");
  const [composerMode, setComposerMode] = useState<
    "agent" | "note" | "customer_sim"
  >("agent");
  const [showEmoji, setShowEmoji] = useState(false);
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [newTag, setNewTag] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const contactMap = useMemo(
    () => new Map(snapshot.contacts.map((c) => [c.id, c])),
    [snapshot.contacts]
  );
  const memberMap = useMemo(
    () => new Map(snapshot.members.map((m) => [m.userId, m])),
    [snapshot.members]
  );

  const counts = useMemo(() => {
    const convs = snapshot.conversations;
    return {
      all: convs.length,
      unassigned: convs.filter((c) => !c.assignedTo).length,
      mine: convs.filter((c) => c.assignedTo === snapshot.user.id).length,
      ai_handled: convs.filter((c) => c.status === "ai_handled").length,
      open: convs.filter((c) => c.status === "open").length,
      pending_human: convs.filter((c) => c.status === "pending_human").length,
      resolved: convs.filter((c) => c.status === "resolved").length,
    };
  }, [snapshot.conversations, snapshot.user.id]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.conversations.filter((c) => {
      if (filter === "unassigned" && c.assignedTo !== null) return false;
      if (filter === "mine" && c.assignedTo !== snapshot.user.id) return false;
      if (filter === "ai_handled" && c.status !== "ai_handled") return false;
      if (filter === "open" && c.status !== "open") return false;
      if (filter === "pending_human" && c.status !== "pending_human")
        return false;
      if (filter === "resolved" && c.status !== "resolved") return false;

      if (!q) return true;
      const contact = contactMap.get(c.contactId);
      return (
        c.subject.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q) ||
        (contact?.fullName.toLowerCase().includes(q) ?? false) ||
        (contact?.company.toLowerCase().includes(q) ?? false)
      );
    });
  }, [snapshot.conversations, filter, search, snapshot.user.id, contactMap]);

  const activeConv =
    snapshot.conversations.find((c) => c.id === selectedConversationId) ||
    filteredConversations[0] ||
    null;

  const activeContact = activeConv
    ? contactMap.get(activeConv.contactId) || null
    : null;

  const activeMessages = useMemo(() => {
    if (!activeConv) return [];
    return snapshot.messages.filter((m) => m.conversationId === activeConv.id);
  }, [snapshot.messages, activeConv]);

  async function patchConversation(payload: Record<string, unknown>) {
    if (!activeConv) return;
    setBusy(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeConv.id, ...payload }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectConv(convId: string) {
    onSelectConversation(convId);
    const target = snapshot.conversations.find((c) => c.id === convId);
    if (target && target.unreadCount > 0) {
      try {
        const res = await fetch("/api/conversations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId: convId, markRead: true }),
        });
        if (res.ok) onSnapshotUpdate(await res.json());
      } catch {
        // Ignore transient mark-read failure
      }
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConv) return;
    if (!composerText.trim() && attachments.length === 0) return;

    setBusy(true);
    try {
      const res = await fetch("/api/conversations/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConv.id,
          body: composerText,
          senderType: composerMode === "customer_sim" ? "customer" : "agent",
          isInternalNote: composerMode === "note",
          attachments,
        }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        setComposerText("");
        setAttachments([]);
        setShowEmoji(false);
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  function handleAttachFile(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    const next: MessageAttachment[] = Array.from(files).map((f, idx) => ({
      id: `att_${Date.now()}_${idx}`,
      name: f.name,
      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
      type: f.type || "application/octet-stream",
    }));
    setAttachments((prev) => [...prev, ...next]);
    e.target.value = "";
  }

  async function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConv || !newTag.trim()) return;
    const updated = Array.from(new Set([...activeConv.tags, newTag.trim()]));
    setNewTag("");
    setShowTagInput(false);
    await patchConversation({ tags: updated });
  }

  async function handleRemoveTag(tagToRemove: string) {
    if (!activeConv) return;
    await patchConversation({
      tags: activeConv.tags.filter((t) => t !== tagToRemove),
    });
  }

  const filterOptions: Array<{
    id: InboxFilter;
    label: string;
    count: number;
    highlight?: boolean;
  }> = [
    { id: "all", label: "All chats", count: counts.all },
    { id: "unassigned", label: "Unassigned", count: counts.unassigned },
    { id: "mine", label: "Assigned to me", count: counts.mine },
    { id: "ai_handled", label: "AI handled", count: counts.ai_handled },
    {
      id: "pending_human",
      label: "Human handover",
      count: counts.pending_human,
      highlight: counts.pending_human > 0,
    },
    { id: "open", label: "Open", count: counts.open },
    { id: "resolved", label: "Resolved", count: counts.resolved },
  ];

  const priorityBadge = (p: ConversationPriority) => {
    const map = {
      urgent: "bg-rose-50 text-rose-700 border-rose-200",
      high: "bg-amber-50 text-amber-700 border-amber-200",
      normal: "bg-slate-100 text-slate-600 border-slate-200",
      low: "bg-slate-50 text-slate-400 border-slate-200",
    }[p];
    return (
      <span
        className={cn(
          "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
          map
        )}
      >
        {p}
      </span>
    );
  };

  return (
    <div className="rounded-[28px] border border-white/70 bg-white/54 backdrop-blur-lg shadow-[0_14px_38px_rgba(2,6,23,0.14),inset_0_1px_0_rgba(255,255,255,0.8)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px] lg:h-[calc(100vh-180px)]">
      {/* Column 1: Inbox Views */}
      <div className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-slate-200/60 bg-white/40 p-3.5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between px-2 mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Queues
            </span>
            <button
              onClick={onOpenNewModal}
              className="rounded-full bg-[#1B1D22] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-indigo-600 transition-colors cursor-pointer"
            >
              + Ticket
            </button>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFilter(opt.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                  filter === opt.id
                    ? "bg-[#1E1F23] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/60"
                )}
              >
                <span className="truncate">{opt.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    filter === opt.id
                      ? "bg-white/20 text-white"
                      : opt.highlight
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200/80 text-slate-600"
                  )}
                >
                  {opt.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block rounded-2xl bg-white/70 border border-white px-3 py-2.5 mt-4 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5 font-semibold text-[#181A1F]">
            <Bot className="h-3.5 w-3.5 text-indigo-600" />
            <span>{snapshot.aiAgent.name}</span>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed">
            {snapshot.aiAgent.enabled
              ? "Auto-replies active. Pauses when an agent takes over."
              : "AI auto-replies paused."}
          </p>
        </div>
      </div>

      {/* Column 2: Conversation List */}
      <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200/70 flex flex-col min-h-[260px] lg:min-h-0">
        <div className="p-3 border-b border-slate-100">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer or message..."
              className="w-full rounded-full border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Inbox className="h-7 w-7 mx-auto mb-2 text-slate-300" />
              No conversations match this filter.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const contact = contactMap.get(conv.contactId);
              const isSelected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  onClick={() => handleSelectConv(conv.id)}
                  className={cn(
                    "w-full text-left p-3.5 transition-colors cursor-pointer",
                    isSelected
                      ? "bg-indigo-50/60 border-l-2 border-l-indigo-600"
                      : "hover:bg-slate-50/90"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={contact?.fullName || "Customer"}
                        color={contact?.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-[#181A1F]">
                            {contact?.fullName}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                          )}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {conv.subject}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-1 text-[11px] text-slate-500">
                    {conv.lastMessagePreview}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <StatusPill status={conv.status} />
                    {priorityBadge(conv.priority)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Column 3: Active Thread & Controls */}
      <div className="lg:col-span-7 flex flex-col min-h-[420px] lg:min-h-0 bg-white/35">
        {!activeConv || !activeContact ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Inbox className="h-10 w-10 text-slate-300 mb-3" />
            <h3 className="text-sm font-semibold text-[#181A1F]">
              Select a conversation
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-xs">
              Pick a customer thread from the middle column to view history,
              assign agents, or test AI handover.
            </p>
          </div>
        ) : (
          <>
            {/* Thread Top Controls Bar */}
            <div className="border-b border-slate-200/60 bg-white/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={activeContact.fullName}
                  color={activeContact.avatarColor}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#181A1F] truncate">
                      {activeContact.fullName}
                    </h3>
                    <span className="text-xs text-slate-400">
                      · {activeContact.company}
                    </span>
                    <StatusPill status={activeConv.status} />
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 truncate">
                    <span>{activeContact.email}</span>
                    <span>·</span>
                    <span className="uppercase text-[10px] font-medium text-slate-400">
                      {activeConv.channel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Assignee Select */}
                <select
                  aria-label="Assign agent"
                  disabled={busy}
                  value={activeConv.assignedTo || ""}
                  onChange={(e) =>
                    patchConversation({
                      assignedTo: e.target.value || null,
                    })
                  }
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">Unassigned</option>
                  {snapshot.members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.fullName} ({m.role})
                    </option>
                  ))}
                </select>

                {/* Handover controls */}
                {activeConv.aiPaused ? (
                  <button
                    onClick={() =>
                      patchConversation({ handoverAction: "return_to_ai" })
                    }
                    disabled={busy}
                    className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    Return to AI
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      patchConversation({ handoverAction: "take_over" })
                    }
                    disabled={busy}
                    className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Hand className="h-3.5 w-3.5" />
                    Take Over
                  </button>
                )}

                {activeConv.status === "resolved" ? (
                  <button
                    onClick={() => patchConversation({ status: "open" })}
                    disabled={busy}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen
                  </button>
                ) : (
                  <button
                    onClick={() => patchConversation({ status: "resolved" })}
                    disabled={busy}
                    className="rounded-full bg-[#1E1F23] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Resolve
                  </button>
                )}
              </div>
            </div>

            {/* Tags & Human Handover Banner */}
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="h-3 w-3 text-slate-400" />
                {activeConv.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                  >
                    {t}
                    <button
                      onClick={() => handleRemoveTag(t)}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
                {showTagInput ? (
                  <form onSubmit={handleAddTag} className="inline-flex gap-1">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Tag..."
                      className="w-24 rounded-full border border-indigo-300 bg-white px-2 py-0.5 text-[10px] outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="text-[10px] font-semibold text-indigo-600"
                    >
                      Add
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={() => setShowTagInput(true)}
                    className="rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[10px] text-slate-500 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer"
                  >
                    + Tag
                  </button>
                )}
              </div>

              {activeConv.status === "pending_human" && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900">
                  <AlertCircle className="h-3 w-3" />
                  Handover Queue — AI Paused
                </div>
              )}
              {activeConv.aiPaused && activeConv.status !== "pending_human" && (
                <div className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                  <UserCheck className="h-3 w-3 text-indigo-600" />
                  Human handling (AI paused)
                </div>
              )}
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {activeMessages.map((msg) => {
                if (msg.senderType === "system") {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <div className="rounded-full border border-amber-200 bg-amber-50/80 px-3.5 py-1 text-[11px] font-medium text-amber-900">
                        {msg.body}
                      </div>
                    </div>
                  );
                }

                const isCustomer = msg.senderType === "customer";
                const isNote = msg.isInternalNote;
                const isAI = msg.senderType === "ai";

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col max-w-[82%]",
                      isCustomer ? "items-start" : "ml-auto items-end"
                    )}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                      {isAI && <Bot className="h-3 w-3 text-indigo-500" />}
                      {isNote && <Lock className="h-3 w-3 text-amber-600" />}
                      <span className="font-medium text-slate-600">
                        {msg.senderName}
                      </span>
                      {isNote && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-semibold text-amber-800">
                          Internal Note
                        </span>
                      )}
                      {isAI && msg.metadata?.mode && (
                        <span className="rounded-full bg-indigo-50 px-1.5 py-0.2 text-[9px] font-medium text-indigo-600">
                          {msg.metadata.mode === "gemini"
                            ? "Gemini AI"
                            : msg.metadata.mode === "groq"
                            ? "Groq AI"
                            : msg.metadata.mode === "openai"
                            ? "OpenAI"
                            : "Demo RAG"}
                        </span>
                      )}
                      <span>· {formatShortTime(msg.createdAt)}</span>
                    </div>

                    <div
                      className={cn(
                        "rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs",
                        isNote
                          ? "bg-amber-50 border border-amber-200 text-amber-950"
                          : isCustomer
                          ? "bg-white border border-slate-200/80 text-[#181A1F] rounded-tl-sm"
                          : isAI
                          ? "bg-indigo-600 text-white rounded-tr-sm"
                          : "bg-[#1E1F23] text-white rounded-tr-sm"
                      )}
                    >
                      <p className="whitespace-pre-wrap">{msg.body}</p>

                      {msg.attachments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.attachments.map((att) => (
                            <div
                              key={att.id}
                              className={cn(
                                "flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px]",
                                isCustomer
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-white/15 text-white"
                              )}
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate font-medium">
                                {att.name}
                              </span>
                              <span className="opacity-70 shrink-0">
                                ({att.size})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {isAI &&
                        msg.metadata?.sourcesUsed &&
                        msg.metadata.sourcesUsed.length > 0 && (
                          <div className="mt-2 pt-1.5 border-t border-white/20 text-[10px] text-indigo-100">
                            Sources: {msg.metadata.sourcesUsed.join(", ")}
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              className="border-t border-slate-200/60 bg-white/75 p-3.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex rounded-full bg-slate-200/60 p-0.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setComposerMode("agent")}
                    className={cn(
                      "rounded-full px-3.5 py-1 transition-all cursor-pointer",
                      composerMode === "agent"
                        ? "bg-[#1B1D22] text-white"
                        : "text-slate-600"
                    )}
                  >
                    Reply to Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("note")}
                    className={cn(
                      "rounded-full px-3.5 py-1 transition-all flex items-center gap-1 cursor-pointer",
                      composerMode === "note"
                        ? "bg-amber-500 text-white"
                        : "text-slate-600"
                    )}
                  >
                    <Lock className="h-3 w-3" />
                    Private Note
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setComposerMode((m) =>
                      m === "customer_sim" ? "agent" : "customer_sim"
                    )
                  }
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10px] font-medium flex items-center gap-1 transition-colors cursor-pointer",
                    composerMode === "customer_sim"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-500 hover:bg-slate-200/60"
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                  {composerMode === "customer_sim"
                    ? "Testing Visitor Msg (Exit)"
                    : "Test Visitor Msg"}
                </button>
              </div>

              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {attachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-700"
                    >
                      <FileText className="h-3 w-3 text-indigo-600" />
                      {att.name}
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) =>
                            prev.filter((a) => a.id !== att.id)
                          )
                        }
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div
                className={cn(
                  "rounded-2xl border p-2 transition-colors",
                  composerMode === "note"
                    ? "border-amber-300 bg-amber-50/40"
                    : composerMode === "customer_sim"
                    ? "border-indigo-300 bg-indigo-50/30"
                    : "border-slate-200 bg-slate-50/60"
                )}
              >
                <textarea
                  rows={2}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder={
                    composerMode === "note"
                      ? "Write a private internal note visible only to your team..."
                      : composerMode === "customer_sim"
                      ? "Type as the customer to test live AI RAG response & handover..."
                      : "Write your reply to the customer..."
                  }
                  className="w-full resize-none bg-transparent px-2 py-1 text-xs text-[#181A1F] outline-none placeholder:text-slate-400"
                />

                <div className="mt-1 flex items-center justify-between pt-1 border-t border-slate-200/50">
                  <div className="relative flex items-center gap-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleAttachFile}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Attach file"
                      className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEmoji((v) => !v)}
                      title="Insert emoji"
                      className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
                    >
                      <Smile className="h-4 w-4" />
                    </button>
                    {showEmoji && (
                      <div className="absolute bottom-9 left-0 z-20 flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 shadow-lg">
                        {EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              setComposerText((prev) => prev + em);
                              setShowEmoji(false);
                            }}
                            className="hover:scale-125 transition-transform text-sm cursor-pointer"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    )}
                    {activeConv.status !== "pending_human" && (
                      <button
                        type="button"
                        onClick={() =>
                          patchConversation({
                            handoverAction: "escalate_human",
                          })
                        }
                        className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium text-slate-500 hover:bg-amber-50 hover:text-amber-800 cursor-pointer"
                      >
                        <UserPlus className="h-3 w-3" />
                        Escalate
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-medium text-white flex items-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer",
                      composerMode === "note"
                        ? "bg-amber-600 hover:bg-amber-700"
                        : composerMode === "customer_sim"
                        ? "bg-indigo-600 hover:bg-indigo-700"
                        : "bg-[#1E1F23] hover:bg-[#2B2D33]"
                    )}
                  >
                    <span>
                      {composerMode === "note"
                        ? "Save Note"
                        : composerMode === "customer_sim"
                        ? "Send & Trigger AI"
                        : "Send Reply"}
                    </span>
                    <Send className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
