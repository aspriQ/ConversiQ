"use client";

import React, { useState } from "react";
import {
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Sliders,
} from "lucide-react";
import { BentoCard } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { ResponseTone, WorkspaceSnapshot } from "@/types/conversiq";

const TONES: ResponseTone[] = [
  "Professional",
  "Friendly",
  "Conversational",
  "Formal",
];

const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Japanese",
];

const AVATAR_COLORS = ["#4F46E5", "#1E1F23", "#7C3AED", "#0F766E", "#2563EB"];

interface PreviewMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  confidence?: number;
  sourcesUsed?: string[];
  shouldHandover?: boolean;
  mode?: string;
}

export function AIAgentView({
  snapshot,
  onSnapshotUpdate,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
}) {
  const agent = snapshot.aiAgent;
  const [name, setName] = useState(agent.name);
  const [avatarColor, setAvatarColor] = useState(agent.avatarColor);
  const [welcomeMessage, setWelcomeMessage] = useState(agent.welcomeMessage);
  const [systemInstructions, setSystemInstructions] = useState(
    agent.systemInstructions
  );
  const [responseTone, setResponseTone] = useState<ResponseTone>(
    agent.responseTone
  );
  const [supportedLanguages, setSupportedLanguages] = useState<string[]>(
    agent.supportedLanguages
  );
  const [enabled, setEnabled] = useState(agent.enabled);
  const [handoverEnabled, setHandoverEnabled] = useState(agent.handoverEnabled);
  const [confidenceThreshold, setConfidenceThreshold] = useState(
    agent.confidenceThreshold
  );
  const [handoverMessage, setHandoverMessage] = useState(agent.handoverMessage);
  const [businessInfo, setBusinessInfo] = useState(agent.businessInfo);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [providerOpen, setProviderOpen] = useState(false);
  const [providerChoice, setProviderChoice] = useState<
    "gemini" | "groq" | "openai"
  >("gemini");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [providerBusy, setProviderBusy] = useState(false);
  const [providerError, setProviderError] = useState("");

  const [previewInput, setPreviewInput] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewChat, setPreviewChat] = useState<PreviewMessage[]>([
    {
      id: "init",
      role: "assistant",
      text: agent.welcomeMessage,
    },
  ]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/ai-agent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          avatarColor,
          welcomeMessage,
          systemInstructions,
          responseTone,
          supportedLanguages,
          enabled,
          handoverEnabled,
          confidenceThreshold,
          handoverMessage,
          businessInfo,
        }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setSaving(false);
    }
  }

  function toggleLanguage(lang: string) {
    setSupportedLanguages((prev) =>
      prev.includes(lang)
        ? prev.length > 1
          ? prev.filter((l) => l !== lang)
          : prev
        : [...prev, lang]
    );
  }

  async function sendPreviewPrompt(promptText: string) {
    const q = promptText.trim();
    if (!q || previewBusy) return;

    const userEntry: PreviewMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: q,
    };
    const nextHistory = [...previewChat, userEntry];
    setPreviewChat(nextHistory);
    setPreviewInput("");
    setPreviewBusy(true);

    try {
      const res = await fetch("/api/ai-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPreviewChat((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: "assistant",
            text: data.reply,
            confidence: data.confidence,
            sourcesUsed: data.sourcesUsed,
            shouldHandover: data.shouldHandover,
            mode: data.mode,
          },
        ]);
      }
    } catch {
      setPreviewChat((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          text: "Unable to reach AI endpoint right now. Please try again.",
        },
      ]);
    } finally {
      setPreviewBusy(false);
    }
  }

  async function handleConnectProvider(e: React.FormEvent) {
    e.preventDefault();
    setProviderError("");
    setProviderBusy(true);
    try {
      const res = await fetch("/api/ai-provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerChoice,
          apiKey: apiKeyInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProviderError(data.error || "Failed to verify key.");
        return;
      }
      onSnapshotUpdate(data);
      setApiKeyInput("");
      setProviderOpen(false);
    } catch {
      setProviderError("Network error while verifying API key.");
    } finally {
      setProviderBusy(false);
    }
  }

  async function handleDisconnectProvider() {
    setProviderBusy(true);
    setProviderError("");
    try {
      const res = await fetch("/api/ai-provider", { method: "DELETE" });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
      }
    } catch {
      setProviderError("Network error while disconnecting key.");
    } finally {
      setProviderBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Mode Status Banner & Free AI Provider Connector */}
      <div className="rounded-[26px] border border-white/70 bg-white/54 backdrop-blur-lg px-5 py-3.5 shadow-[0_10px_30px_rgba(2,6,23,0.10),inset_0_1px_0_rgba(255,255,255,0.8)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-indigo-950">
                  {snapshot.aiCapabilities.modeLabel}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-mono text-indigo-700 border border-indigo-200">
                  {snapshot.aiCapabilities.modelName}
                </span>
              </div>
              <p className="text-[11px] text-indigo-700/80">
                {snapshot.aiCapabilities.liveConfigured
                  ? `Connected via server-side secret (${snapshot.aiCapabilities.maskedKeyHint || "env"}) with Knowledge Base RAG grounding.`
                  : "Using local KB-grounded RAG simulation. Connect a free Google Gemini or Groq key to enable live LLM responses."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
              {snapshot.knowledgeSources.length} KB Sources Indexed
            </span>
            {snapshot.aiCapabilities.liveConfigured ? (
              <button
                type="button"
                onClick={handleDisconnectProvider}
                disabled={providerBusy}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Disconnect Key
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setProviderOpen((v) => !v)}
                className="rounded-full bg-[#1E1F23] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="h-3 w-3" />
                Connect Free Gemini AI
              </button>
            )}
          </div>
        </div>

        {providerOpen && (
          <form
            onSubmit={handleConnectProvider}
            className="rounded-2xl bg-white border border-indigo-200 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#181A1F]">
                Connect Free AI Provider (Stored Server-Side Only)
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-indigo-600 hover:underline"
              >
                Get free Gemini API key →
              </a>
            </div>

            {providerError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-medium text-rose-700">
                {providerError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <select
                value={providerChoice}
                onChange={(e) =>
                  setProviderChoice(
                    e.target.value as "gemini" | "groq" | "openai"
                  )
                }
                className="sm:col-span-4 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none"
              >
                <option value="gemini">Google Gemini (Free Tier)</option>
                <option value="groq">Groq Llama 3.3 (Free Tier)</option>
                <option value="openai">OpenAI GPT-4o-mini (Paid)</option>
              </select>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  providerChoice === "gemini"
                    ? "Paste GEMINI_API_KEY (AIza...)"
                    : providerChoice === "groq"
                    ? "Paste GROQ_API_KEY (gsk_...)"
                    : "Paste OPENAI_API_KEY (sk-...)"
                }
                className="sm:col-span-5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                required
              />
              <button
                type="submit"
                disabled={providerBusy}
                className="sm:col-span-3 rounded-full bg-[#1E1F23] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {providerBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Verify & Connect
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: AI Configuration Form */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 space-y-5"
        >
          <BentoCard>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Sliders className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-semibold text-[#181A1F]">
                  Agent Identity & Behavior
                </h2>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-xs font-medium text-slate-600">
                  {enabled ? "AI Enabled" : "AI Disabled"}
                </span>
                <button
                  type="button"
                  onClick={() => setEnabled((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                    enabled ? "bg-indigo-600" : "bg-slate-300"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                      enabled ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Agent Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Avatar Accent
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {AVATAR_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setAvatarColor(col)}
                      className={cn(
                        "h-7 w-7 rounded-full transition-transform cursor-pointer",
                        avatarColor === col &&
                          "ring-2 ring-offset-2 ring-indigo-500 scale-110"
                      )}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Welcome Message
              </label>
              <input
                type="text"
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Response Tone
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setResponseTone(t)}
                    className={cn(
                      "rounded-2xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer",
                      responseTone === t
                        ? "border-[#1E1F23] bg-[#1E1F23] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Supported Languages
              </label>
              <div className="flex flex-wrap gap-1.5">
                {LANGUAGES.map((lang) => {
                  const active = supportedLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[11px] font-medium transition-all cursor-pointer",
                        active
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      )}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                System Instructions
              </label>
              <textarea
                rows={3}
                value={systemInstructions}
                onChange={(e) => setSystemInstructions(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Information Context
              </label>
              <textarea
                rows={3}
                value={businessInfo}
                onChange={(e) => setBusinessInfo(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </BentoCard>

          <BentoCard>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-[#181A1F]">
                  Human Handover Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHandoverEnabled((v) => !v)}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                  handoverEnabled ? "bg-[#1E1F23]" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    handoverEnabled ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">
                    Confidence Escalation Threshold
                  </span>
                  <span className="font-semibold text-indigo-600">
                    {Math.round(confidenceThreshold * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={0.85}
                  step={0.05}
                  value={confidenceThreshold}
                  onChange={(e) =>
                    setConfidenceThreshold(parseFloat(e.target.value))
                  }
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Handover Message
                </label>
                <input
                  type="text"
                  value={handoverMessage}
                  onChange={(e) => setHandoverMessage(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  AI Agent configuration saved
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Changes apply immediately to Inbox & Chat Widget
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#1E1F23] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#2B2D33] disabled:opacity-60 flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Configuration
              </button>
            </div>
          </BentoCard>
        </form>

        {/* Right: Live AI Agent Test Panel */}
        <div className="xl:col-span-5">
          <BentoCard className="h-full flex flex-col justify-between min-h-[580px]">
            <div>
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-9 w-9 rounded-2xl text-white flex items-center justify-center"
                    style={{ backgroundColor: avatarColor }}
                  >
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#181A1F]">
                      {name} — Admin Test Sandbox
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Test your AI before publishing · Tone: {responseTone}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewChat([
                      { id: "reset", role: "assistant", text: welcomeMessage },
                    ])
                  }
                  title="Reset conversation"
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Quick Test Prompts */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[
                  "What are your pricing plans?",
                  "What is your refund policy?",
                  "How do webhooks verify signatures?",
                  "Can I speak to a human?",
                  "Do you offer yacht insurance?",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => sendPreviewPrompt(sample)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat stream */}
            <div className="my-4 flex-1 overflow-y-auto max-h-[390px] space-y-3 pr-1">
              {previewChat.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "flex flex-col max-w-[88%]",
                    m.role === "user" ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                      m.role === "user"
                        ? "bg-[#1E1F23] text-white rounded-tr-sm"
                        : "bg-slate-100 text-[#181A1F] rounded-tl-sm"
                    )}
                  >
                    {m.text}
                  </div>
                  {m.role === "assistant" &&
                    (m.sourcesUsed?.length || m.shouldHandover) && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1">
                        {m.shouldHandover && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            Handover Triggered
                          </span>
                        )}
                        {m.sourcesUsed?.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700"
                          >
                            KB: {s}
                          </span>
                        ))}
                        {m.confidence !== undefined && (
                          <span className="text-[10px] text-slate-400">
                            {Math.round(m.confidence * 100)}% match
                          </span>
                        )}
                      </div>
                    )}
                </div>
              ))}
              {previewBusy && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Searching Knowledge Base...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPreviewPrompt(previewInput);
              }}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/70 p-1.5"
            >
              <input
                type="text"
                value={previewInput}
                onChange={(e) => setPreviewInput(e.target.value)}
                placeholder="Ask your AI agent a test question..."
                className="flex-1 bg-transparent px-3 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={previewBusy || !previewInput.trim()}
                className="rounded-full bg-[#1E1F23] p-2 text-white hover:bg-indigo-600 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </BentoCard>
        </div>
      </div>
    </div>
  );
}
