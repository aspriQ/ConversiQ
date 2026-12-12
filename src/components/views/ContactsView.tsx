"use client";

import React, { useMemo, useState } from "react";
import {
  Edit3,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Avatar, BentoCard, StatusPill } from "@/components/ui/primitives";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Contact, ContactStatus, WorkspaceSnapshot } from "@/types/conversiq";

const STATUSES: Array<"All" | ContactStatus> = [
  "All",
  "VIP",
  "Active",
  "Lead",
  "Inactive",
];

export function ContactsView({
  snapshot,
  onSnapshotUpdate,
  onOpenConversation,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
  onOpenConversation: (conversationId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ContactStatus>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<ContactStatus>("Active");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.contacts.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [snapshot.contacts, search, statusFilter]);

  const selectedContact =
    snapshot.contacts.find((c) => c.id === selectedId) || null;

  const contactConversations = useMemo(() => {
    if (!selectedContact) return [];
    return snapshot.conversations.filter(
      (conv) => conv.contactId === selectedContact.id
    );
  }, [snapshot.conversations, selectedContact]);

  function openAdd() {
    setEditing(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setCompany("");
    setStatus("Active");
    setTagsText("");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(c: Contact) {
    setEditing(c);
    setFullName(c.fullName);
    setEmail(c.email);
    setPhone(c.phone);
    setCompany(c.company);
    setStatus(c.status);
    setTagsText(c.tags.join(", "));
    setNotes(c.notes);
    setModalOpen(true);
  }

  function handleSelectRow(c: Contact) {
    setSelectedId(c.id);
    setNoteDraft(c.notes);
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/contacts", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? { id: editing.id, fullName, email, phone, company, status, tags, notes }
            : { fullName, email, phone, company, status, tags, notes }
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
      const res = await fetch(`/api/contacts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (selectedId === id) setSelectedId(null);
        onSnapshotUpdate(await res.json());
      }
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveNotes() {
    if (!selectedContact) return;
    setBusy(true);
    try {
      const res = await fetch("/api/contacts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedContact.id, notes: noteDraft }),
      });
      if (res.ok) onSnapshotUpdate(await res.json());
    } catch {
      // Prevent unhandled network rejection
    } finally {
      setBusy(false);
    }
  }

  const statusPill = (st: ContactStatus) => {
    const cls = {
      VIP: "bg-indigo-50 text-indigo-700 border-indigo-200",
      Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Lead: "bg-amber-50 text-amber-800 border-amber-200",
      Inactive: "bg-slate-100 text-slate-500 border-slate-200",
    }[st];
    return (
      <span
        className={cn(
          "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
          cls
        )}
      >
        {st}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className={selectedContact ? "xl:col-span-8" : "xl:col-span-12"}>
        <BentoCard>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    statusFilter === s
                      ? "bg-[#1E1F23] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search contacts..."
                  className="w-full rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <button
                onClick={openAdd}
                className="rounded-full bg-[#1E1F23] px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Contact
              </button>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 px-3">Contact Info</th>
                  <th className="py-2.5 px-3">Chats</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Tags</th>
                  <th className="py-2.5 px-3">Last Seen</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => handleSelectRow(c)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      selectedContact?.id === c.id
                        ? "bg-indigo-50/50"
                        : "hover:bg-slate-50/80"
                    )}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={c.fullName} color={c.avatarColor} size="sm" />
                        <div>
                          <div className="font-semibold text-[#181A1F]">
                            {c.fullName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {c.company}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-700">{c.email}</div>
                      <div className="text-[11px] text-slate-400">{c.phone}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#181A1F]">
                      {c.totalConversations}
                    </td>
                    <td className="py-3 px-3">{statusPill(c.status)}</td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(c.lastInteractionAt)}
                    </td>
                    <td
                      className="py-3 pl-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => openEdit(c)}
                        className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#181A1F] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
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
        </BentoCard>
      </div>

      {/* Detailed Customer Profile Panel */}
      {selectedContact && (
        <div className="xl:col-span-4">
          <BentoCard className="sticky top-4 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Avatar
                  name={selectedContact.fullName}
                  color={selectedContact.avatarColor}
                  size="lg"
                />
                <div>
                  <h3 className="text-base font-semibold text-[#181A1F]">
                    {selectedContact.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedContact.company}
                  </p>
                  <div className="mt-1">{statusPill(selectedContact.status)}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F6F7F9] p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span>{selectedContact.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <span>{selectedContact.phone}</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#181A1F] mb-1.5">
                Internal Customer Notes
              </div>
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add account context, SLA notes..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={handleSaveNotes}
                  disabled={busy}
                  className="rounded-full bg-[#1E1F23] px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-600 cursor-pointer"
                >
                  Save Note
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#181A1F] mb-2">
                Previous Conversations ({contactConversations.length})
              </div>
              {contactConversations.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No conversations recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {contactConversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => onOpenConversation(conv.id)}
                      className="w-full text-left rounded-2xl border border-slate-200/80 p-3 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181A1F] truncate flex items-center gap-1.5">
                          <MessageSquare className="h-3 w-3 text-indigo-600 shrink-0" />
                          {conv.subject}
                        </span>
                        <StatusPill status={conv.status} />
                      </div>
                      <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                        {conv.lastMessagePreview}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </BentoCard>
        </div>
      )}

      {/* Add / Edit Contact Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#181A1F]">
                {editing ? "Edit Contact" : "New Customer Contact"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveModal} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ContactStatus)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="Lead">Lead</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="Enterprise, SSO"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  {editing ? "Save Contact" : "Create Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
