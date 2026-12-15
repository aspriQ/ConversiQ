"use client";

import React, { useState } from "react";
import {
  Bot,
  Check,
  Code2,
  Copy,
  Loader2,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import { BentoCard } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { WorkspaceSnapshot } from "@/types/conversiq";

const COLORS = ["#4F46E5", "#1E1F23", "#7C3AED", "#0F766E", "#2563EB", "#E11D48"];

export function WidgetView({
  snapshot,
  onSnapshotUpdate,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
}) {
  const cfg = snapshot.widgetConfig;
  const [primaryColor, setPrimaryColor] = useState(cfg.primaryColor);
  const [chatbotName, setChatbotName] = useState(cfg.chatbotName);
  const [welcomeMessage, setWelcomeMessage] = useState(cfg.welcomeMessage);
  const [greeting, setGreeting] = useState(cfg.greeting);
  const [position, setPosition] = useState<"bottom-left" | "bottom-right">(
    cfg.position
  );
  const [isOnline, setIsOnline] = useState(cfg.isOnline);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [copied, setCopied] = useState(false);

  // Interactive preview widget state
  const [widgetOpen, setWidgetOpen] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [syncToInbox, setSyncToInbox] = useState(false);
  const [widgetMsgs, setWidgetMsgs] = useState<
    Array<{ id: string; role: "user" | "assistant"; text: string }>
  >([{ id: "w0", role: "assistant", text: cfg.welcomeMessage }]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://nexora-ui.netlify.app/";

  const installSnippet = `<!-- ConversiQ Live Chat Widget (${snapshot.activeWorkspace.name}) -->
<script>
  window.ConversiQSettings = {
    workspaceId: "${snapshot.activeWorkspace.id}",
    chatbotName: "${chatbotName.replace(/"/g, '\\"')}",
    primaryColor: "${primaryColor}",
    position: "${position}"
  };
</script>
<script async src="${origin}/widget-loader.js?ws=${snapshot.activeWorkspace.id}"></script>`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    try {
      const res = await fetch("/api/widget", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryColor,
          chatbotName,
          welcomeMessage,
          greeting,
          position,
          isOnline,
        }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        setSavedOk(true);
        setTimeout(() => setSavedOk(false), 2400);
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(installSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }

  async function handleWidgetSend(e: React.FormEvent) {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg || typing) return;
    const next = [...widgetMsgs, { id: `u_${Date.now()}`, role: "user" as const, text: msg }];
    setWidgetMsgs(next);
    setChatInput("");
    setTyping(true);

    try {
      const res = await fetch("/api/widget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          history: next.map((m) => ({ role: m.role, text: m.text })),
          createInboxThread: syncToInbox,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setWidgetMsgs((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: "assistant", text: data.reply },
        ]);
        if (data.snapshot && syncToInbox) {
          onSnapshotUpdate(data.snapshot);
        }
      }
    } catch {
      setWidgetMsgs((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          text: "Unable to connect right now. Please retry.",
        },
      ]);
    } finally {
      setTyping(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Appearance + Installation Snippet */}
      <div className="xl:col-span-6 space-y-5">
        <BentoCard>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#181A1F]">
                  Widget Appearance
                </h2>
                <p className="text-xs text-slate-500">
                  Customize how ConversiQ appears on {snapshot.activeWorkspace.websiteUrl}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <span>{isOnline ? "Online" : "Offline"}</span>
                <button
                  type="button"
                  onClick={() => setIsOnline((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                    isOnline ? "bg-emerald-500" : "bg-slate-300"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                      isOnline ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Chatbot Display Name
                </label>
                <input
                  type="text"
                  value={chatbotName}
                  onChange={(e) => setChatbotName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Launcher Position
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["bottom-left", "bottom-right"] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setPosition(pos)}
                      className={cn(
                        "rounded-2xl border px-3 py-2 text-xs font-medium capitalize cursor-pointer",
                        position === pos
                          ? "border-[#1E1F23] bg-[#1E1F23] text-white"
                          : "border-slate-200 bg-white text-slate-600"
                      )}
                    >
                      {pos.replace("-", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPrimaryColor(c)}
                    className={cn(
                      "h-7 w-7 rounded-full transition-transform cursor-pointer",
                      primaryColor === c &&
                        "ring-2 ring-offset-2 ring-indigo-500 scale-110"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="ml-2 w-24 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Status Greeting
              </label>
              <input
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Welcome Message
              </label>
              <textarea
                rows={2}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              {savedOk ? (
                <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" />
                  Widget settings saved
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Workspace ID: {snapshot.activeWorkspace.id}
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Widget
              </button>
            </div>
          </form>
        </BentoCard>

        {/* Installation Snippet */}
        <BentoCard dark>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-white">
                Website Installation Snippet
              </h3>
            </div>
            <button
              onClick={handleCopy}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1E1F23] hover:bg-indigo-50 flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Snippet
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-2xl bg-[#131417] p-4 text-[11px] leading-relaxed text-indigo-200 font-mono border border-white/10">
            <code>{installSnippet}</code>
          </pre>

          <p className="mt-3 text-[11px] text-slate-400 leading-relaxed">
            Paste this script before the closing{" "}
            <code className="text-slate-200">&lt;/body&gt;</code> tag of your
            website or Next.js root layout. It automatically binds to workspace{" "}
            <strong className="text-white">{snapshot.activeWorkspace.name}</strong>.
          </p>
        </BentoCard>
      </div>

      {/* Right: Interactive Visitor Preview */}
      <div className="xl:col-span-6">
        <BentoCard className="h-full min-h-[600px] flex flex-col justify-between bg-white/55 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 rounded-full bg-white/80 px-3 py-0.5 text-[11px] text-slate-500 border border-white">
                {snapshot.activeWorkspace.websiteUrl}
              </span>
            </div>

            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
              Visitor Preview
            </span>
          </div>

          {/* Simulated host website content */}
          <div className="my-auto px-4 py-8 text-center max-w-sm mx-auto opacity-65 select-none">
            <div className="inline-block rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-slate-500 border border-slate-200 mb-3">
              Customer Website Preview
            </div>
            <h4 className="text-lg font-bold text-[#181A1F]">
              {snapshot.activeWorkspace.name} Help Center
            </h4>
            <p className="mt-2 text-xs text-slate-500">
              Click the floating launcher ({position}) to test your live
              ConversiQ chat widget with real Knowledge Base retrieval.
            </p>
          </div>

          {/* Floating Chat Window & Launcher */}
          <div
            className={cn(
              "mt-4 flex flex-col gap-3",
              position === "bottom-right" ? "items-end" : "items-start"
            )}
          >
            {widgetOpen && (
              <div className="w-full max-w-[340px] rounded-[24px] border border-slate-200 bg-white shadow-2xl overflow-hidden">
                {/* Widget Header */}
                <div
                  className="p-4 text-white flex items-center justify-between"
                  style={{ backgroundColor: primaryColor }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-2xl bg-white/20 flex items-center justify-center">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold flex items-center gap-1.5">
                        {chatbotName}
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            isOnline ? "bg-emerald-300" : "bg-slate-300"
                          )}
                        />
                      </div>
                      <div className="text-[11px] text-white/80">
                        {isOnline ? greeting : "Currently offline — leave a message"}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setWidgetOpen(false)}
                    className="rounded-full p-1 text-white/80 hover:bg-white/15 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Widget Messages */}
                <div className="h-[260px] overflow-y-auto p-3.5 space-y-2.5 bg-[#FAFAFB]">
                  {widgetMsgs.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed",
                        m.role === "user"
                          ? "ml-auto text-white rounded-tr-sm"
                          : "bg-white border border-slate-200/80 text-[#181A1F] rounded-tl-sm"
                      )}
                      style={
                        m.role === "user" ? { backgroundColor: primaryColor } : undefined
                      }
                    >
                      {m.text}
                    </div>
                  ))}
                  {typing && (
                    <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white border border-slate-200 px-3 py-2 text-[11px] text-slate-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                    </div>
                  )}
                </div>

                {/* Widget Input */}
                <form
                  onSubmit={handleWidgetSend}
                  className="border-t border-slate-100 bg-white p-2.5 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask a question..."
                    className="flex-1 rounded-full bg-slate-100 px-3.5 py-2 text-xs outline-none focus:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={typing || !chatInput.trim()}
                    className="h-8 w-8 rounded-full text-white flex items-center justify-center disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>

                <div className="bg-white pb-2 text-center text-[9px] text-slate-400">
                  Powered by ConversiQ · ASPRIQ
                </div>
              </div>
            )}

            <button
              onClick={() => setWidgetOpen((v) => !v)}
              className="h-13 w-13 rounded-full text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
              style={{ backgroundColor: primaryColor }}
              aria-label="Toggle chat widget"
            >
              {widgetOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <MessageCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </BentoCard>
      </div>
    </div>
  );
}
