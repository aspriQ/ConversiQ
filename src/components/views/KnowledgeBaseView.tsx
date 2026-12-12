"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { BentoCard } from "@/components/ui/primitives";
import { cn, formatRelativeTime } from "@/lib/utils";
import type {
  KnowledgeSource,
  KnowledgeSourceType,
  WorkspaceSnapshot,
} from "@/types/conversiq";

export function KnowledgeBaseView({
  snapshot,
  onSnapshotUpdate,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeSource | null>(null);

  const [sourceType, setSourceType] = useState<KnowledgeSourceType>("manual");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [content, setContent] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const set = new Set(snapshot.knowledgeSources.map((k) => k.category));
    return ["All", ...Array.from(set)];
  }, [snapshot.knowledgeSources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.knowledgeSources.filter((k) => {
      if (categoryFilter !== "All" && k.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        k.title.toLowerCase().includes(q) ||
        k.content.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q) ||
        (k.question?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [snapshot.knowledgeSources, search, categoryFilter]);

  function openAddModal(presetType: KnowledgeSourceType = "manual") {
    setEditing(null);
    setSourceType(presetType);
    setTitle("");
    setCategory("General");
    setContent("");
    setQuestion("");
    setAnswer("");
    setSourceUrl("");
    setFileName("");
    setModalOpen(true);
  }

  function openEditModal(src: KnowledgeSource) {
    setEditing(src);
    setSourceType(src.sourceType);
    setTitle(src.title);
    setCategory(src.category);
    setContent(src.content);
    setQuestion(src.question || "");
    setAnswer(src.answer || "");
    setSourceUrl(src.sourceUrl || "");
    setFileName(src.fileName || "");
    setModalOpen(true);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
    if (file.type === "text/plain" || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
      const text = await file.text();
      setContent(text.slice(0, 8000));
    } else {
      setContent(
        `Uploaded document "${file.name}" (${Math.max(
          1,
          Math.round(file.size / 1024)
        )} KB). Add or refine extracted summary text here for AI retrieval.`
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/knowledge", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? {
                id: editing.id,
                title,
                category,
                content,
                question,
                answer,
              }
            : {
                title,
                sourceType,
                category,
                content,
                question,
                answer,
                sourceUrl,
                fileName,
              }
        ),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        setModalOpen(false);
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/knowledge?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) onSnapshotUpdate(await res.json());
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  const typeBadge = (t: KnowledgeSourceType) => {
    const config = {
      manual: { label: "Manual", icon: BookOpen },
      faq: { label: "FAQ", icon: HelpCircle },
      qa_pair: { label: "Q&A Pair", icon: HelpCircle },
      document: { label: "Document", icon: FileText },
      url: { label: "Website URL", icon: Globe },
    }[t];
    const Icon = config.icon;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-700">
        <Icon className="h-3 w-3 text-indigo-600" />
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Bento Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard dark className="lg:col-span-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Indexed Knowledge</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">
                {snapshot.knowledgeSources.length}
              </span>
              <span className="text-xs text-indigo-300">
                sources · {snapshot.knowledgeChunks.length} chunks
              </span>
            </div>
          </div>
          <button
            onClick={() => openAddModal("manual")}
            className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#1E1F23] hover:bg-indigo-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Source
          </button>
        </BentoCard>

        <BentoCard className="lg:col-span-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#181A1F]">
              Quick Add Knowledge
            </h3>
            <p className="text-xs text-slate-500">
              Your AI Agent automatically retrieves answers from indexed sources.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["faq", "Add FAQ"],
                ["qa_pair", "Q&A Pair"],
                ["document", "Upload PDF / TXT"],
                ["url", "Ingest URL"],
              ] as Array<[KnowledgeSourceType, string]>
            ).map(([t, label]) => (
              <button
                key={t}
                onClick={() => openAddModal(t)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
              >
                + {label}
              </button>
            ))}
          </div>
        </BentoCard>
      </div>

      {/* Search & Category Filter */}
      <BentoCard>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  categoryFilter === cat
                    ? "bg-[#1E1F23] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search knowledge..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <BookOpen className="h-10 w-10 mx-auto text-slate-300 mb-3" />
            <h4 className="text-sm font-semibold text-[#181A1F]">
              No knowledge sources found
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              Add FAQs, documents, or URLs so {snapshot.aiAgent.name} can
              answer customer questions accurately.
            </p>
            <button
              onClick={() => openAddModal("manual")}
              className="mt-4 rounded-full bg-[#1E1F23] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-600 cursor-pointer"
            >
              + Add Knowledge Entry
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Source Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Updated</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((src) => (
                  <tr key={src.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 max-w-md">
                      <div className="font-semibold text-[#181A1F]">
                        {src.title}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {src.content}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {typeBadge(src.sourceType)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] text-slate-600">
                        {src.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {src.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-400">
                      {formatRelativeTime(src.updatedAt)}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(src)}
                        title="Edit"
                        className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#181A1F] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(src.id)}
                        title="Delete"
                        className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </BentoCard>

      {/* Modal for Add / Edit Knowledge */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#181A1F]">
                {editing ? "Edit Knowledge Source" : "Add Knowledge Source"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!editing && (
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["manual", "Manual"],
                      ["faq", "FAQ"],
                      ["qa_pair", "Q&A Pair"],
                      ["document", "Document"],
                      ["url", "URL"],
                    ] as Array<[KnowledgeSourceType, string]>
                  ).map(([t, label]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSourceType(t)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                        sourceType === t
                          ? "bg-[#1E1F23] text-white"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Enterprise SLA Guarantee"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Billing, Security, Onboarding..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              {sourceType === "url" && !editing && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://acmetech.io/docs/security"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              )}

              {sourceType === "document" && !editing && (
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors cursor-pointer"
                  >
                    <Upload className="h-5 w-5 mx-auto text-indigo-600 mb-1" />
                    <div className="text-xs font-medium text-slate-700">
                      {fileName ? `Selected: ${fileName}` : "Upload PDF or TXT file"}
                    </div>
                  </button>
                </div>
              )}

              {(sourceType === "faq" || sourceType === "qa_pair") && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Question
                    </label>
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="What question does this answer?"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Answer
                    </label>
                    <textarea
                      rows={3}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Provide the verified answer..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Knowledge Content
                </label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Enter factual policy, documentation, or product details..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  required={sourceType !== "faq" && sourceType !== "qa_pair"}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editing ? "Save Changes" : "Index Knowledge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
