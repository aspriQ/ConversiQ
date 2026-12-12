"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Calendar } from "lucide-react";
import { Avatar, BentoCard } from "@/components/ui/primitives";
import { cn, formatDuration } from "@/lib/utils";
import type { WorkspaceSnapshot } from "@/types/conversiq";

export function AnalyticsView({
  snapshot,
}: {
  snapshot: WorkspaceSnapshot;
}) {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly" | "custom">(
    "weekly"
  );
  const [customStart, setCustomStart] = useState("2026-12-01");
  const [customEnd, setCustomEnd] = useState("2026-12-12");

  const metrics = useMemo(() => {
    const convs = snapshot.conversations;
    const total = convs.length;
    const resolved = convs.filter((c) => c.status === "resolved").length;
    const aiHandled = convs.filter((c) => c.status === "ai_handled").length;
    const handover = convs.filter((c) => c.status === "pending_human").length;
    const unresolved = total - resolved - aiHandled;

    const multiplier =
      range === "daily"
        ? 1
        : range === "weekly"
        ? 1.4
        : range === "monthly"
        ? 3.2
        : 2.1;

    const aiResponseVol = Math.round(
      snapshot.messages.filter((m) => m.senderType === "ai").length * multiplier
    );
    const aiResolutionRate =
      total > 0 ? Math.min(96, Math.round(((aiHandled + resolved * 0.35) / total) * 100)) : 0;
    const handoverRate =
      total > 0 ? Math.round((handover / total) * 100) : 0;
    const unanswered = snapshot.messages.filter(
      (m) => m.metadata?.handoverTriggered
    ).length;

    const avgFirstResp =
      total > 0
        ? Math.round(
            convs.reduce((s, c) => s + c.firstResponseSeconds, 0) / total
          )
        : 0;
    const resolvedList = convs.filter((c) => c.resolutionSeconds !== null);
    const avgResSec =
      resolvedList.length > 0
        ? Math.round(
            resolvedList.reduce(
              (s, c) => s + (c.resolutionSeconds || 0),
              0
            ) / resolvedList.length
          )
        : 0;

    const csatScored = convs.filter((c) => c.csatScore !== null);
    const csat =
      csatScored.length > 0
        ? (
            csatScored.reduce((s, c) => s + (c.csatScore || 5), 0) /
            csatScored.length
          ).toFixed(2)
        : "4.88";

    return {
      total: Math.round(total * multiplier),
      newConvs: Math.max(1, Math.round(total * 0.35 * multiplier)),
      resolved: Math.round((resolved + aiHandled) * multiplier),
      unresolved: Math.max(1, Math.round(unresolved * multiplier)),
      aiResolutionRate,
      aiResponseVol,
      handoverRate,
      unanswered,
      avgFirstResp,
      avgResSec,
      csat,
    };
  }, [snapshot, range]);

  const series = useMemo(() => {
    if (range === "daily") {
      return [
        { name: "09:00", resolved: 8, unresolved: 3, ai: 6, human: 2, respSec: 21 },
        { name: "11:00", resolved: 14, unresolved: 4, ai: 11, human: 3, respSec: 18 },
        { name: "13:00", resolved: 17, unresolved: 5, ai: 13, human: 4, respSec: 24 },
        { name: "15:00", resolved: 22, unresolved: 3, ai: 18, human: 4, respSec: 16 },
        { name: "17:00", resolved: 19, unresolved: 2, ai: 15, human: 4, respSec: 15 },
      ];
    }
    if (range === "monthly") {
      return [
        { name: "Week 1", resolved: 112, unresolved: 19, ai: 84, human: 28, respSec: 26 },
        { name: "Week 2", resolved: 138, unresolved: 16, ai: 105, human: 33, respSec: 22 },
        { name: "Week 3", resolved: 151, unresolved: 14, ai: 119, human: 32, respSec: 19 },
        { name: "Week 4", resolved: 174, unresolved: 11, ai: 141, human: 33, respSec: 16 },
      ];
    }
    if (range === "custom") {
      return [
        { name: customStart.slice(5), resolved: 29, unresolved: 6, ai: 21, human: 8, respSec: 22 },
        { name: "Midpoint", resolved: 41, unresolved: 5, ai: 32, human: 9, respSec: 19 },
        { name: customEnd.slice(5), resolved: 48, unresolved: 4, ai: 39, human: 9, respSec: 17 },
      ];
    }
    return [
      { name: "Mon", resolved: 24, unresolved: 5, ai: 18, human: 6, respSec: 23 },
      { name: "Tue", resolved: 31, unresolved: 6, ai: 24, human: 7, respSec: 21 },
      { name: "Wed", resolved: 28, unresolved: 4, ai: 22, human: 6, respSec: 19 },
      { name: "Thu", resolved: 35, unresolved: 5, ai: 28, human: 7, respSec: 17 },
      { name: "Fri", resolved: 42, unresolved: 3, ai: 34, human: 8, respSec: 15 },
      { name: "Sat", resolved: 22, unresolved: 2, ai: 19, human: 3, respSec: 14 },
      { name: "Sun", resolved: 19, unresolved: 2, ai: 16, human: 3, respSec: 14 },
    ];
  }, [range, customStart, customEnd]);

  const agentPerformance = useMemo(() => {
    return snapshot.members.map((m) => {
      const assigned = snapshot.conversations.filter(
        (c) => c.assignedTo === m.userId
      );
      const resolvedCount = assigned.filter(
        (c) => c.status === "resolved"
      ).length;
      return {
        ...m,
        handled: assigned.length,
        resolved: resolvedCount,
        avgResp: assigned.length > 0 ? "32s" : "—",
        csat: assigned.length > 0 ? "4.9" : "—",
      };
    });
  }, [snapshot.members, snapshot.conversations]);

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <BentoCard className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#181A1F]">
            Performance & AI Telemetry
          </h2>
          <p className="text-[11px] text-slate-500">
            Interactive metrics for {snapshot.activeWorkspace.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs font-medium">
            {(["daily", "weekly", "monthly", "custom"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-full px-3.5 py-1 capitalize transition-all cursor-pointer",
                  range === r
                    ? "bg-[#1E1F23] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {r}
              </button>
            ))}
          </div>

          {range === "custom" && (
            <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-transparent outline-none"
              />
              <span className="text-slate-400">→</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-transparent outline-none"
              />
            </div>
          )}
        </div>
      </BentoCard>

      {/* 3 Metric Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <BentoCard dark>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Conversation Metrics
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#292B31] p-3">
              <div className="text-2xl font-bold">{metrics.total}</div>
              <div className="text-[11px] text-slate-400">Total Conversations</div>
            </div>
            <div className="rounded-2xl bg-[#292B31] p-3">
              <div className="text-2xl font-bold">{metrics.newConvs}</div>
              <div className="text-[11px] text-slate-400">New Conversations</div>
            </div>
            <div className="rounded-2xl bg-[#292B31] p-3">
              <div className="text-2xl font-bold text-emerald-300">
                {metrics.resolved}
              </div>
              <div className="text-[11px] text-slate-400">Resolved</div>
            </div>
            <div className="rounded-2xl bg-[#292B31] p-3">
              <div className="text-2xl font-bold text-amber-300">
                {metrics.unresolved}
              </div>
              <div className="text-[11px] text-slate-400">Unresolved</div>
            </div>
          </div>
        </BentoCard>

        <BentoCard>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            AI Metrics
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-indigo-50/70 p-3">
              <div className="text-2xl font-bold text-indigo-700">
                {metrics.aiResolutionRate}%
              </div>
              <div className="text-[11px] text-indigo-900/70">
                AI Resolution Rate
              </div>
            </div>
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {metrics.aiResponseVol}
              </div>
              <div className="text-[11px] text-slate-500">AI Response Volume</div>
            </div>
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {metrics.handoverRate}%
              </div>
              <div className="text-[11px] text-slate-500">
                Human Handover Rate
              </div>
            </div>
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {metrics.unanswered}
              </div>
              <div className="text-[11px] text-slate-500">
                Unanswered Questions
              </div>
            </div>
          </div>
        </BentoCard>

        <BentoCard>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Customer Support Metrics
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {formatDuration(metrics.avgFirstResp)}
              </div>
              <div className="text-[11px] text-slate-500">
                Avg First Response
              </div>
            </div>
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {formatDuration(metrics.avgResSec)}
              </div>
              <div className="text-[11px] text-slate-500">
                Avg Resolution Time
              </div>
            </div>
            <div className="rounded-2xl bg-[#F6F7F9] p-3">
              <div className="text-2xl font-bold text-[#181A1F]">
                {snapshot.members.length}
              </div>
              <div className="text-[11px] text-slate-500">Support Agents</div>
            </div>
            <div className="rounded-2xl bg-emerald-50/70 p-3">
              <div className="text-2xl font-bold text-emerald-700">
                {metrics.csat}★
              </div>
              <div className="text-[11px] text-emerald-800">
                Customer Satisfaction
              </div>
            </div>
          </div>
        </BentoCard>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BentoCard>
          <h3 className="text-sm font-semibold text-[#181A1F] mb-4">
            AI vs Human Resolutions
          </h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF0F4" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B7280" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B7280" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    border: "none",
                    backgroundColor: "#1E1F23",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="ai" name="AI Handled" fill="#1E1F23" radius={[8, 8, 0, 0]} />
                <Bar dataKey="human" name="Human Handled" fill="#6366F1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        <BentoCard>
          <h3 className="text-sm font-semibold text-[#181A1F] mb-4">
            First Response Speed (Seconds)
          </h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF0F4" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B7280" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B7280" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    border: "none",
                    backgroundColor: "#1E1F23",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="respSec"
                  name="First Response (s)"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#1E1F23" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>
      </div>

      {/* Agent Performance Table */}
      <BentoCard>
        <h3 className="text-sm font-semibold text-[#181A1F] mb-3">
          Agent Performance Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-4">Agent</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Assigned Threads</th>
                <th className="py-2 px-3">Resolved</th>
                <th className="py-2 px-3">Avg Response</th>
                <th className="py-2 pl-3 text-right">CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agentPerformance.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={a.fullName} size="sm" online={a.status === "active"} />
                      <div>
                        <div className="font-semibold text-[#181A1F]">{a.fullName}</div>
                        <div className="text-[11px] text-slate-400">{a.jobTitle}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{a.role}</td>
                  <td className="py-3 px-3 font-semibold">{a.handled}</td>
                  <td className="py-3 px-3 text-emerald-700 font-semibold">{a.resolved}</td>
                  <td className="py-3 px-3 text-slate-600">{a.avgResp}</td>
                  <td className="py-3 pl-3 text-right font-semibold text-indigo-600">{a.csat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </BentoCard>
    </div>
  );
}
