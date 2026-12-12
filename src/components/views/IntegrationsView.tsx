"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Globe,
  Hash,
  Loader2,
  MessageSquare,
  Sheet,
  Webhook,
  Workflow,
  X,
} from "lucide-react";
import { BentoCard } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { IntegrationItem, WorkspaceSnapshot } from "@/types/conversiq";

export function IntegrationsView({
  snapshot,
  onSnapshotUpdate,
  onOpenWidgetStudio,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
  onOpenWidgetStudio: () => void;
}) {
  const [configuring, setConfiguring] = useState<IntegrationItem | null>(null);
  const [configDraft, setConfigDraft] = useState<Record<string, string>>({});
  const [connectedDraft, setConnectedDraft] = useState(false);
  const [busy, setBusy] = useState(false);

  function openConfigure(item: IntegrationItem) {
    if (item.provider === "widget") {
      onOpenWidgetStudio();
      return;
    }
    setConfiguring(item);
    setConfigDraft({ ...item.config });
    setConnectedDraft(item.connected);
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!configuring) return;
    setBusy(true);
    try {
      const res = await fetch("/api/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: configuring.id,
          connected: connectedDraft,
          config: configDraft,
        }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        setConfiguring(null);
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  const iconFor = (provider: IntegrationItem["provider"]) => {
    switch (provider) {
      case "widget":
        return Globe;
      case "whatsapp":
        return MessageSquare;
      case "slack":
        return Hash;
      case "google_sheets":
        return Sheet;
      case "zapier":
        return Workflow;
      case "webhooks":
      default:
        return Webhook;
    }
  };

  return (
    <div className="space-y-5">
      <BentoCard className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#181A1F]">
            Integrations Marketplace
          </h2>
          <p className="text-xs text-slate-500">
            Connect channels and automation webhooks. Demo-labelled connectors
            operate in sandbox simulation unless live API credentials are added.
          </p>
        </div>
        <button
          onClick={onOpenWidgetStudio}
          className="rounded-full bg-[#1E1F23] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-600 cursor-pointer"
        >
          Open Website Widget Studio →
        </button>
      </BentoCard>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {snapshot.integrations.map((item) => {
          const Icon = iconFor(item.provider);
          return (
            <BentoCard
              key={item.id}
              className="flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="h-11 w-11 rounded-2xl bg-[#1E1F23] text-white flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.isDemo && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Demo Sandbox
                      </span>
                    )}
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                        item.connected
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      )}
                    >
                      {item.connected && <CheckCircle2 className="h-3 w-3" />}
                      {item.connected ? "Connected" : "Not Connected"}
                    </span>
                  </div>
                </div>

                <h3 className="mt-4 text-sm font-semibold text-[#181A1F]">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 truncate max-w-[160px]">
                  {Object.values(item.config)[0] || "Ready to configure"}
                </span>
                <button
                  onClick={() => openConfigure(item)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-[#181A1F] hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  Configure
                </button>
              </div>
            </BentoCard>
          );
        })}
      </div>

      {configuring && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-[#181A1F]">
                  Configure {configuring.name}
                </h3>
                {configuring.isDemo && (
                  <p className="text-[11px] text-amber-700">
                    Demo Interface — simulated connection without live external credentials.
                  </p>
                )}
              </div>
              <button
                onClick={() => setConfiguring(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-3.5">
              <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs font-medium cursor-pointer">
                <span>Connection Status</span>
                <button
                  type="button"
                  onClick={() => setConnectedDraft((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                    connectedDraft ? "bg-emerald-500" : "bg-slate-300"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                      connectedDraft ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </label>

              {Object.entries(configDraft).length === 0 ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Webhook / Channel Target
                  </label>
                  <input
                    type="text"
                    value={configDraft.target || ""}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, target: e.target.value })
                    }
                    placeholder="#support-alerts or endpoint URL"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  />
                </div>
              ) : (
                Object.entries(configDraft).map(([k, v]) => (
                  <div key={k}>
                    <label className="block text-xs font-medium text-slate-700 mb-1 capitalize">
                      {k}
                    </label>
                    <input
                      type="text"
                      value={v}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, [k]: e.target.value })
                      }
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                    />
                  </div>
                ))
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfiguring(null)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Integration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
