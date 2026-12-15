"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  Sparkles,
  Users,
  AlertTriangle,
} from "lucide-react";
import { Avatar, BentoCard, StatusPill } from "@/components/ui/primitives";
import { formatDuration, formatRelativeTime, cn } from "@/lib/utils";
import type { WorkspaceSnapshot } from "@/types/conversiq";

export function OverviewView({
  snapshot,
  onOpenConversation,
  onNavigate,
  onNewConversation,
}: {
  snapshot: WorkspaceSnapshot;
  onOpenConversation: (conversationId: string) => void;
  onNavigate: (tab: string) => void;
  onNewConversation: () => void;
}) {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");

  const stats = useMemo(() => {
    const convs = snapshot.conversations;
    const total = convs.length;
    const active = convs.filter((c) => c.status !== "resolved").length;
    const aiResolved = convs.filter((c) => c.status === "ai_handled").length;
    const escalated = convs.filter((c) => c.status === "pending_human").length;
    const open = convs.filter((c) => c.status === "open").length;
    const resolved = convs.filter((c) => c.status === "resolved").length;

    const avgFirstResp =
      total > 0
        ? Math.round(
            convs.reduce((acc, c) => acc + c.firstResponseSeconds, 0) / total
          )
        : 0;

    const resolvedList = convs.filter((c) => c.resolutionSeconds !== null);
    const avgResolutionSec =
      resolvedList.length > 0
        ? Math.round(
            resolvedList.reduce(
              (acc, c) => acc + (c.resolutionSeconds || 0),
              0
            ) / resolvedList.length
          )
        : 0;

    const aiMessages = snapshot.messages.filter(
      (m) => m.senderType === "ai"
    ).length;

    const unansweredOrEscalated = snapshot.messages.filter(
      (m) => m.metadata?.handoverTriggered
    ).length;

    const aiResolutionRate =
      total > 0 ? Math.round(((aiResolved + resolved * 0.4) / total) * 100) : 0;

    const csatScored = convs.filter((c) => c.csatScore !== null);
    const avgCsat =
      csatScored.length > 0
        ? (
            csatScored.reduce((acc, c) => acc + (c.csatScore || 5), 0) /
            csatScored.length
          ).toFixed(1)
        : "4.9";

    const activeAgents = snapshot.members.filter(
      (m) => m.status === "active"
    ).length;

    return {
      total,
      active,
      aiResolved,
      escalated,
      open,
      resolved,
      avgFirstResp,
      avgResolutionSec,
      aiMessages,
      unansweredOrEscalated,
      aiResolutionRate: Math.min(98, aiResolutionRate),
      avgCsat,
      activeAgents,
    };
  }, [snapshot]);

  const chartData = useMemo(() => {
    const scale = Math.max(1, Math.round(stats.total / 18));
    if (period === "daily") {
      return [
        { label: "08:00", ai: 4 * scale, human: 2 * scale },
        { label: "10:00", ai: 9 * scale, human: 4 * scale },
        { label: "12:00", ai: 14 * scale, human: 5 * scale },
        { label: "14:00", ai: 12 * scale, human: 6 * scale },
        { label: "16:00", ai: 19 * scale, human: 5 * scale },
        { label: "18:00", ai: 16 * scale, human: 3 * scale },
        { label: "20:00", ai: 11 * scale, human: 2 * scale },
      ];
    }
    if (period === "monthly") {
      return [
        { label: "Wk 1", ai: 68 * scale, human: 31 * scale },
        { label: "Wk 2", ai: 82 * scale, human: 35 * scale },
        { label: "Wk 3", ai: 95 * scale, human: 29 * scale },
        { label: "Wk 4", ai: 118 * scale, human: 32 * scale },
      ];
    }
    return [
      { label: "M", ai: 18 * scale, human: 11 * scale },
      { label: "T", ai: 24 * scale, human: 14 * scale },
      { label: "W", ai: 21 * scale, human: 12 * scale },
      { label: "T", ai: 29 * scale, human: 10 * scale },
      { label: "F", ai: 36 * scale, human: 13 * scale },
      { label: "S", ai: 28 * scale, human: 8 * scale },
      { label: "S", ai: 22 * scale, human: 7 * scale },
    ];
  }, [period, stats.total]);

  const recentConversations = snapshot.conversations.slice(0, 2);
  const contactMap = useMemo(
    () => new Map(snapshot.contacts.map((c) => [c.id, c])),
    [snapshot.contacts]
  );
  const memberMap = useMemo(
    () => new Map(snapshot.members.map((m) => [m.userId, m])),
    [snapshot.members]
  );

  function handleDownloadReport() {
    const csvRows = [
      ["Metric", "Value", "Workspace"].join(","),
      ["Total Conversations", String(stats.total), snapshot.activeWorkspace.name].join(","),
      ["Active Conversations", String(stats.active), snapshot.activeWorkspace.name].join(","),
      ["AI Handled", String(stats.aiResolved), snapshot.activeWorkspace.name].join(","),
      ["Human Escalated", String(stats.escalated), snapshot.activeWorkspace.name].join(","),
      ["Avg First Response (sec)", String(stats.avgFirstResp), snapshot.activeWorkspace.name].join(","),
      ["AI Resolution Rate (%)", String(stats.aiResolutionRate), snapshot.activeWorkspace.name].join(","),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${snapshot.activeWorkspace.slug}-overview-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Row 1: 3-Card Glass Bento Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Dark Obsidian Glass Hero Card */}
        <BentoCard dark className="xl:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium text-white">
                Support Overview
              </span>
              <button
                onClick={() => onNavigate("inbox")}
                title="Go to Support Inbox"
                className="h-8 w-8 rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 items-center">
              <div className="pr-3 border-r border-white/10">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-white">
                    {stats.total}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    +14%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Total chats
                </p>
              </div>
              <div className="pl-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-white">
                    {formatDuration(stats.avgFirstResp)}
                  </span>
                  <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                    -18%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Avg first reply
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <button
              onClick={() => onNavigate("inbox")}
              className="rounded-2xl bg-white/90 px-3 py-3.5 text-left text-[#181A1F] hover:bg-white transition-colors cursor-pointer"
            >
              <div className="h-5 w-5 rounded-full border border-slate-400/50 flex items-center justify-center mb-2">
                <span className="h-2 w-2 rounded-full bg-indigo-600" />
              </div>
              <div className="text-2xl font-bold leading-none">
                {stats.active}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">
                Open
              </div>
            </button>

            <button
              onClick={() => onNavigate("ai-agent")}
              className="rounded-2xl bg-white/90 px-3 py-3.5 text-left text-[#181A1F] hover:bg-white transition-colors cursor-pointer"
            >
              <div className="h-5 w-5 rounded-full border border-dashed border-slate-400 flex items-center justify-center mb-2">
                <Bot className="h-3 w-3 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold leading-none">
                {stats.aiResolved}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">
                AI Solved
              </div>
            </button>

            <button
              onClick={() => onNavigate("inbox")}
              className="rounded-2xl bg-white/90 px-3 py-3.5 text-left text-[#181A1F] hover:bg-white transition-colors cursor-pointer"
            >
              <div className="h-5 w-5 rounded-full border border-slate-400/50 flex items-center justify-center mb-2">
                <AlertTriangle className="h-3 w-3 text-amber-600" />
              </div>
              <div className="text-2xl font-bold leading-none">
                {stats.escalated}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">
                Human Queue
              </div>
            </button>
          </div>
        </BentoCard>

        {/* Conversation Volume Glass Card */}
        <BentoCard className="xl:col-span-4 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#181A1F]">
                Chat Volume
              </h3>
              <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="chat-volume-ai-legend h-2 w-2 rounded-full bg-[#1B1D22]" />
                  AI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  Human Agents
                </span>
              </div>
            </div>

            <div className="inline-flex rounded-full bg-slate-200/60 p-0.5 text-[11px] font-medium">
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "rounded-full px-2.5 py-1 capitalize transition-all cursor-pointer",
                    period === p
                      ? "bg-[#1B1D22] text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-[175px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 14, right: 8, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="aiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-ai-line, #1B1D22)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--chart-ai-line, #1B1D22)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="humanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148,163,184,0.2)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--chart-axis, #6B7280)", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1B1D22",
                    border: "none",
                    borderRadius: "9999px",
                    padding: "6px 12px",
                    color: "#FFFFFF",
                    fontSize: "11px",
                  }}
                  itemStyle={{ color: "#FFFFFF" }}
                  labelStyle={{ display: "none" }}
                />
                <Area
                  type="monotone"
                  dataKey="ai"
                  name="AI"
                  stroke="var(--chart-ai-line, #1B1D22)"
                  strokeWidth={2.2}
                  fill="url(#aiGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="human"
                  name="Human Agents"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fill="url(#humanGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        {/* AI Performance Glass Card */}
        <BentoCard className="xl:col-span-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#181A1F]">
                AI Efficiency
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                <span className="font-semibold text-indigo-600">+18%</span>{" "}
                automated resolution
              </p>
            </div>
            <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 border border-indigo-200/70">
              {snapshot.aiAgent.enabled ? "AI On" : "AI Paused"}
            </span>
          </div>

          <div className="my-3 flex items-center justify-between gap-4">
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#1B1D22]" />
                <span className="text-slate-500">AI Replies:</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.aiMessages}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                <span className="text-slate-500">Handovers:</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.escalated}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                <span className="text-slate-500">Unanswered:</span>
                <span className="font-semibold text-[#181A1F]">
                  {stats.unansweredOrEscalated}
                </span>
              </div>
            </div>

            <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#1B1D22"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(stats.aiResolutionRate / 100) * 264} 264`}
                />
                <circle
                  cx="50"
                  cy="50"
                  r="31"
                  fill="none"
                  stroke="rgba(148,163,184,0.2)"
                  strokeWidth="5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="31"
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="152 195"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-[#181A1F]">
                  {stats.aiResolutionRate}%
                </span>
                <span className="text-[9px] text-slate-500 uppercase tracking-wider">
                  AI Rate
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onNavigate("analytics")}
              title="View Full Analytics"
              className="h-9 w-9 rounded-full bg-[#1B1D22] text-white hover:bg-indigo-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <button
              onClick={handleDownloadReport}
              className="flex-1 rounded-full border border-white/70 bg-white/55 px-4 py-2 text-xs font-medium text-[#181A1F] hover:bg-white/80 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Download Report</span>
              <Download className="h-3.5 w-3.5 text-slate-500" />
            </button>
          </div>
        </BentoCard>
      </div>

      {/* Row 2: Team SLA Health + Recent Customer Chats */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <BentoCard className="xl:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#181A1F]">
                Team Health
              </h3>
              <button
                onClick={() => onNavigate("settings")}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Manage Team →
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl bg-white/45 border border-white/65 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-xl bg-[#1B1D22] text-white flex items-center justify-center">
                    <Users className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-medium text-slate-800">
                    Agents Online
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#181A1F]">
                  {stats.activeAgents} / {snapshot.members.length}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-white/45 border border-white/65 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-medium text-slate-800">
                    Avg Resolution
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#181A1F]">
                  {formatDuration(stats.avgResolutionSec)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-white/45 border border-white/65 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-medium text-slate-700">
                    Customer Satisfaction
                  </span>
                </div>
                <span className="text-sm font-bold text-indigo-700">
                  {stats.avgCsat} / 5.0
                </span>
              </div>
            </div>
          </div>
        </BentoCard>

        <div className="xl:col-span-8 flex flex-col">
          <div className="mb-3 flex items-center justify-between rounded-full border border-white/65 bg-white/50 backdrop-blur-lg px-4 py-1.5">
            <h3 className="text-[14px] font-semibold text-[#181A1F]">
              Latest Customer Conversations
            </h3>
            <button
              onClick={() => onNavigate("inbox")}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              Open Inbox →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
            {recentConversations.map((conv) => {
              const contact = contactMap.get(conv.contactId);
              const assignee = conv.assignedTo
                ? memberMap.get(conv.assignedTo)
                : null;
              return (
                <button
                  key={conv.id}
                  onClick={() => onOpenConversation(conv.id)}
                  className="text-left rounded-[24px] border border-white/70 bg-white/54 backdrop-blur-lg p-4 shadow-[0_12px_32px_rgba(2,6,23,0.12),inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-white/72 hover:border-indigo-200 transition-all flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={contact?.fullName || "Customer"}
                        color={contact?.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#181A1F]">
                          {contact?.fullName}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {contact?.company}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs text-slate-600 leading-relaxed">
                      {conv.lastMessagePreview}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/50 flex items-center justify-between gap-2">
                    <StatusPill status={conv.status} />
                    <span className="text-[10px] text-slate-400 truncate">
                      {assignee ? assignee.fullName.split(" ")[0] : "Unassigned"} ·{" "}
                      {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              onClick={onNewConversation}
              className="rounded-[24px] border-2 border-dashed border-white/70 bg-white/38 backdrop-blur-lg p-4 hover:border-white hover:bg-white/56 transition-all flex flex-col items-center justify-center gap-2 text-slate-900 hover:text-indigo-700 min-h-[156px] shadow-[0_10px_28px_rgba(2,6,23,0.1)] cursor-pointer"
            >
              <div className="h-9 w-9 rounded-full bg-white shadow-xs flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold">Create Test Ticket</span>
              <span className="text-[11px] text-slate-600 text-center">
                Verify AI & Inbox routing
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
