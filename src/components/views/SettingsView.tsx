"use client";

import React, { useState } from "react";
import {
  Bell,
  Building2,
  CheckCircle2,
  Loader2,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar, BentoCard } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { UserRole, WorkspaceSnapshot } from "@/types/conversiq";

export function SettingsView({
  snapshot,
  onSnapshotUpdate,
  onLogout,
}: {
  snapshot: WorkspaceSnapshot;
  onSnapshotUpdate: (next: WorkspaceSnapshot) => void;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<
    "workspace" | "team" | "notifications" | "security"
  >("workspace");

  // Workspace form
  const ws = snapshot.activeWorkspace;
  const [wsName, setWsName] = useState(ws.name);
  const [wsEmail, setWsEmail] = useState(ws.businessEmail);
  const [wsUrl, setWsUrl] = useState(ws.websiteUrl);
  const [wsTz, setWsTz] = useState(ws.timezone);

  // Team invite
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("Agent");

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState(ws.notificationPrefs);

  // Security password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function flashSuccess(msg: string) {
    setErrorMsg("");
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3000);
  }

  async function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wsName,
          businessEmail: wsEmail,
          websiteUrl: wsUrl,
          timezone: wsTz,
        }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        flashSuccess("Workspace settings updated.");
      }
    } catch {
      setErrorMsg("Network error while saving workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: inviteName,
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to invite member.");
        return;
      }
      onSnapshotUpdate(data);
      setInviteName("");
      setInviteEmail("");
      flashSuccess("Team member invited.");
    } catch {
      setErrorMsg("Network error while inviting member.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(memberId: string, role: UserRole) {
    try {
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, role }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        flashSuccess("Member role updated.");
      } else {
        setErrorMsg("Unable to update role.");
      }
    } catch {
      setErrorMsg("Network error while updating role.");
    }
  }

  async function handleRemoveMember(memberId: string) {
    try {
      const res = await fetch(
        `/api/team?memberId=${encodeURIComponent(memberId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to remove member.");
        return;
      }
      onSnapshotUpdate(data);
      flashSuccess("Member removed.");
    } catch {
      setErrorMsg("Network error while removing member.");
    }
  }

  async function handleSaveNotifications() {
    setBusy(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationPrefs: notifPrefs }),
      });
      if (res.ok) {
        onSnapshotUpdate(await res.json());
        flashSuccess("Notification preferences saved.");
      }
    } catch {
      setErrorMsg("Network error while saving notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passwordUpdate: { currentPassword, newPassword },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update password.");
        return;
      }
      onSnapshotUpdate(data);
      setCurrentPassword("");
      setNewPassword("");
      flashSuccess("Password updated cleanly.");
    } catch {
      setErrorMsg("Network error while updating password.");
    } finally {
      setBusy(false);
    }
  }

  const tabs = [
    { id: "workspace", label: "Workspace", icon: Building2 },
    { id: "team", label: "Team Management", icon: Users },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white p-1 border border-slate-200/80 shadow-2xs">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  setErrorMsg("");
                }}
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer",
                  tab === t.id
                    ? "bg-[#1E1F23] text-white"
                    : "text-slate-600 hover:text-[#181A1F]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3.5 py-1.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}
      </div>

      {tab === "workspace" && (
        <BentoCard className="max-w-2xl">
          <h3 className="text-base font-semibold text-[#181A1F]">
            Workspace Details
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure organization profile and regional defaults.
          </p>

          <form onSubmit={handleSaveWorkspace} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Business Support Email
                </label>
                <input
                  type="email"
                  value={wsEmail}
                  onChange={(e) => setWsEmail(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Website URL
                </label>
                <input
                  type="url"
                  value={wsUrl}
                  onChange={(e) => setWsUrl(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Time Zone
                </label>
                <select
                  value={wsTz}
                  onChange={(e) => setWsTz(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                >
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                  <option value="UTC">UTC</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Workspace
              </button>
            </div>
          </form>
        </BentoCard>
      )}

      {tab === "team" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <BentoCard className="xl:col-span-7">
            <h3 className="text-base font-semibold text-[#181A1F] mb-4">
              Workspace Team ({snapshot.members.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {snapshot.members.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={m.fullName}
                      size="sm"
                      online={m.status === "active"}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#181A1F]">
                        {m.fullName}
                        {m.userId === snapshot.user.id && (
                          <span className="ml-1.5 text-[10px] text-indigo-600">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {m.email} · {m.status}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={m.role}
                      onChange={(e) =>
                        handleRoleChange(m.id, e.target.value as UserRole)
                      }
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium outline-none"
                    >
                      <option value="Owner">Owner</option>
                      <option value="Admin">Admin</option>
                      <option value="Agent">Agent</option>
                    </select>
                    {m.userId !== snapshot.user.id && (
                      <button
                        onClick={() => handleRemoveMember(m.id)}
                        title="Remove member"
                        className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="xl:col-span-5">
            <h3 className="text-base font-semibold text-[#181A1F] flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-indigo-600" />
              Invite Team Member
            </h3>
            <form onSubmit={handleInviteMember} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Jordan Lee"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="jordan@acmetech.io"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                >
                  <option value="Agent">Agent</option>
                  <option value="Admin">Admin</option>
                  <option value="Owner">Owner</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-[#1E1F23] px-5 py-2.5 text-xs font-medium text-white hover:bg-indigo-600 cursor-pointer"
              >
                Send Workspace Invite
              </button>
            </form>
          </BentoCard>
        </div>
      )}

      {tab === "notifications" && (
        <BentoCard className="max-w-xl space-y-4">
          <h3 className="text-base font-semibold text-[#181A1F]">
            Alert Preferences
          </h3>
          {(
            [
              ["newConversation", "New conversation alerts", "Notify agents when a new chat arrives."],
              ["unassignedAlert", "Unassigned conversation alerts", "Escalate threads left unassigned for 5+ minutes."],
              ["humanHandover", "Human handover alerts", "High-priority ping whenever AI requests human takeover."],
              ["soundEnabled", "Desktop audio chimes", "Play a subtle notification chime for incoming replies."],
            ] as const
          ).map(([key, title, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-2xl bg-[#F6F7F9] px-4 py-3"
            >
              <div>
                <div className="text-xs font-semibold text-[#181A1F]">{title}</div>
                <div className="text-[11px] text-slate-500">{desc}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setNotifPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                  notifPrefs[key] ? "bg-indigo-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    notifPrefs[key] ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          ))}
          <div className="flex justify-end pt-2">
            <button
              onClick={handleSaveNotifications}
              disabled={busy}
              className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 cursor-pointer"
            >
              Save Alert Preferences
            </button>
          </div>
        </BentoCard>
      )}

      {tab === "security" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <BentoCard>
            <h3 className="text-base font-semibold text-[#181A1F] mb-3">
              Update Password
            </h3>
            <form onSubmit={handlePasswordUpdate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Password (8+ characters)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[#1E1F23] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 cursor-pointer"
              >
                Change Password
              </button>
            </form>
          </BentoCard>

          <BentoCard>
            <h3 className="text-base font-semibold text-[#181A1F] mb-2">
              Session & Account
            </h3>
            <p className="text-xs text-slate-500">
              Signed in as <strong>{snapshot.user.email}</strong>
            </p>
            <div className="mt-4 rounded-2xl bg-[#F6F7F9] p-3.5 text-xs space-y-1">
              <div className="font-semibold text-[#181A1F]">Active Session</div>
              <div className="text-slate-500">
                HTTP-Only HMAC-signed cookie · Workspace isolation active
              </div>
            </div>
            <button
              onClick={onLogout}
              className="mt-5 rounded-full border border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              Sign Out of ConversiQ
            </button>
          </BentoCard>
        </div>
      )}
    </div>
  );
}
