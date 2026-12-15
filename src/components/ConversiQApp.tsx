"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronDown,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Plug,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
  Loader2,
} from "lucide-react";
import { Avatar, BrandLogo } from "@/components/ui/primitives";
import { OverviewView } from "@/components/views/OverviewView";
import { InboxView } from "@/components/views/InboxView";
import { AIAgentView } from "@/components/views/AIAgentView";
import { KnowledgeBaseView } from "@/components/views/KnowledgeBaseView";
import { ContactsView } from "@/components/views/ContactsView";
import { AnalyticsView } from "@/components/views/AnalyticsView";
import { WidgetView } from "@/components/views/WidgetView";
import { IntegrationsView } from "@/components/views/IntegrationsView";
import { SettingsView } from "@/components/views/SettingsView";
import { apiRequest } from "@/lib/api-client";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { ConversationChannel, WorkspaceSnapshot } from "@/types/conversiq";

type NavKey =
  | "overview"
  | "inbox"
  | "ai-agent"
  | "knowledge"
  | "contacts"
  | "analytics"
  | "integrations"
  | "widget"
  | "settings";

type Theme = "light" | "dark";

export function ConversiQApp({
  initialSnapshot,
}: {
  initialSnapshot: WorkspaceSnapshot;
}) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(initialSnapshot);
  const [activeTab, setActiveTab] = useState<NavKey>("overview");
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    initialSnapshot.conversations[0]?.id || null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");

  const [notifOpen, setNotifOpen] = useState(false);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const [notificationPosition, setNotificationPosition] = useState({
    top: 0,
    right: 16,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);

  const [newContactId, setNewContactId] = useState(
    initialSnapshot.contacts[0]?.id || ""
  );
  const [newSubject, setNewSubject] = useState("");
  const [newChannel, setNewChannel] = useState<ConversationChannel>("widget");
  const [newMessage, setNewMessage] = useState("");
  const [creatingChat, setCreatingChat] = useState(false);
  const [bannerError, setBannerError] = useState("");

  const unreadNotifications = useMemo(
    () => snapshot.notifications.filter((n) => !n.isRead).length,
    [snapshot.notifications]
  );

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("conversiq-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
    }
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("conversiq-theme", nextTheme);
  }

  useEffect(() => {
    if (!notifOpen) return;

    const updateNotificationPosition = () => {
      const button = notificationButtonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      setNotificationPosition({
        top: rect.bottom + 8,
        right: Math.max(16, window.innerWidth - rect.right),
      });
    };

    updateNotificationPosition();
    window.addEventListener("resize", updateNotificationPosition);
    window.addEventListener("scroll", updateNotificationPosition, true);
    return () => {
      window.removeEventListener("resize", updateNotificationPosition);
      window.removeEventListener("scroll", updateNotificationPosition, true);
    };
  }, [notifOpen]);

  const openInboxCount = useMemo(
    () =>
      snapshot.conversations.filter(
        (c) => c.status === "open" || c.status === "pending_human"
      ).length,
    [snapshot.conversations]
  );

  async function handleSwitchWorkspace(workspaceId: string) {
    setBannerError("");
    const result = await apiRequest<WorkspaceSnapshot>("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    if (!result.ok) {
      setBannerError(result.error);
      return;
    }
    setSnapshot(result.data);
    setSelectedConvId(result.data.conversations[0]?.id || null);
    setNewContactId(result.data.contacts[0]?.id || "");
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect to login even if server connection was interrupted
    }
    router.push("/login");
    router.refresh();
  }

  async function handleMarkNotificationsRead() {
    const result = await apiRequest<WorkspaceSnapshot>("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (result.ok) {
      setSnapshot(result.data);
    } else {
      setBannerError(result.error);
    }
  }

  async function handleCreateConversation(e: React.FormEvent) {
    e.preventDefault();
    setCreatingChat(true);
    setBannerError("");
    try {
      const result = await apiRequest<{
        conversationId: string;
        snapshot: WorkspaceSnapshot;
      }>("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: newContactId || snapshot.contacts[0]?.id,
          subject: newSubject || "Customer Support Inquiry",
          channel: newChannel,
          initialMessage:
            newMessage || "Hi! What is included in the Pro plan?",
        }),
      });
      if (!result.ok) {
        setBannerError(result.error);
        return;
      }
      setSnapshot(result.data.snapshot);
      setSelectedConvId(result.data.conversationId);
      setNewChatOpen(false);
      setNewSubject("");
      setNewMessage("");
      setActiveTab("inbox");
    } finally {
      setCreatingChat(false);
    }
  }

  function openConversation(id: string) {
    setSelectedConvId(id);
    setActiveTab("inbox");
  }

  const navItems: Array<{
    id: NavKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "inbox", label: "Inbox", icon: Inbox, badge: openInboxCount },
    { id: "ai-agent", label: "AI Agent", icon: Bot },
    { id: "knowledge", label: "Knowledge Base", icon: BookOpen },
    { id: "contacts", label: "Contacts", icon: Users },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "widget", label: "Chat Widget", icon: MessageCircle },
    { id: "integrations", label: "Integrations", icon: Plug },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const pageMeta: Record<NavKey, { title: string; subtitle: string }> = {
    overview: {
      title: `Hi, ${snapshot.user.fullName.split(" ")[0]}!`,
      subtitle: `${snapshot.activeWorkspace.name} · Support Admin Console`,
    },
    inbox: {
      title: "Support Inbox",
      subtitle: "Reply to customers, assign agents, and manage AI handovers",
    },
    "ai-agent": {
      title: "AI Agent Configuration",
      subtitle: "Train behavior, tone, and test AI before customers interact",
    },
    knowledge: {
      title: "Knowledge Base",
      subtitle: "Upload company docs & FAQs that power your AI replies",
    },
    contacts: {
      title: "Customer Directory",
      subtitle: "Manage customer profiles, notes, and chat history",
    },
    analytics: {
      title: "Support Analytics",
      subtitle: "Monitor resolution rates, response speed, and team output",
    },
    widget: {
      title: "Website Chat Widget",
      subtitle: "Customize appearance and copy the embed code for your site",
    },
    integrations: {
      title: "Integrations",
      subtitle: "Connect channels and webhook automations to your workspace",
    },
    settings: {
      title: "Workspace Settings",
      subtitle: "Manage company info, team roles, alerts, and security",
    },
  };

  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { contacts: [], conversations: [], knowledge: [] };
    return {
      contacts: snapshot.contacts
        .filter(
          (c) =>
            c.fullName.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        )
        .slice(0, 4),
      conversations: snapshot.conversations
        .filter(
          (c) =>
            c.subject.toLowerCase().includes(q) ||
            c.lastMessagePreview.toLowerCase().includes(q)
        )
        .slice(0, 4),
      knowledge: snapshot.knowledgeSources
        .filter((k) => k.title.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [globalQuery, snapshot]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-2 pt-1 pb-6 flex items-center justify-between">
          <BrandLogo />
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-all cursor-pointer",
                  active
                    ? "bg-[#1B1D22] text-white shadow-sm"
                    : "text-[#565C68] hover:bg-white/70 hover:text-[#181A1F]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-indigo-300" : "text-slate-400"
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-indigo-500 text-white"
                        : "bg-indigo-100/80 text-indigo-900 font-bold"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Workspace Switcher & Admin Profile */}
      <div className="mt-6 pt-4 border-t border-white/45 space-y-3">
        <div className="relative">
          <select
            aria-label="Switch workspace"
            value={snapshot.activeWorkspace.id}
            onChange={(e) => handleSwitchWorkspace(e.target.value)}
            className="w-full [-webkit-appearance:none] appearance-none rounded-2xl border border-white/65 bg-white/45 px-3 py-2 pr-8 text-xs font-semibold text-[#181A1F] outline-none hover:bg-white/70 cursor-pointer"
          >
            {snapshot.workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/45 border border-white/65 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={snapshot.user.fullName} size="sm" online />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#181A1F]">
                {snapshot.user.fullName}
              </div>
              <div className="truncate text-[10px] text-slate-500">
                Admin
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-rose-600 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div data-theme={theme} className="min-h-screen p-2 sm:p-4 lg:p-6">
      {/* Balanced Frosted Glass Outer Shell */}
      <div className="mx-auto max-w-[1520px] rounded-[34px] border border-white/55 bg-white/12 backdrop-blur-sm p-3 sm:p-5 shadow-[0_32px_90px_rgba(2,6,23,0.40),inset_0_1px_0_rgba(255,255,255,0.65)] flex gap-5 min-h-[calc(100vh-3rem)]">
        {/* Floating Frosted Glass Sidebar */}
        <aside className="hidden lg:flex w-[236px] shrink-0 flex-col rounded-[28px] border border-white/70 bg-white/54 backdrop-blur-lg p-4 shadow-[0_14px_38px_rgba(2,6,23,0.15),inset_0_1px_0_rgba(255,255,255,0.8)] sticky top-5 h-[calc(100vh-5.5rem)] overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Mobile Glass Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/35 backdrop-blur-xs flex">
            <aside className="w-[265px] bg-white/90 backdrop-blur-xl h-full p-4 shadow-2xl overflow-y-auto">
              {sidebarContent}
            </aside>
            <div
              className="flex-1"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {/* Clean Glass Top Bar */}
            <header className="relative z-50 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/70 bg-white/54 backdrop-blur-lg px-5 py-3 shadow-[0_10px_30px_rgba(2,6,23,0.10),inset_0_1px_0_rgba(255,255,255,0.8)]">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden h-10 w-10 rounded-full bg-white/80 backdrop-blur-md border border-white flex items-center justify-center text-slate-700"
                  aria-label="Open navigation"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#181A1F]">
                    {pageMeta[activeTab].title}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {pageMeta[activeTab].subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 relative">
                <button
                  onClick={toggleTheme}
                  aria-label={`Switch to ${theme === "light" ? "black glass" : "light glass"} theme`}
                  aria-pressed={theme === "dark"}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-white cursor-pointer"
                >
                  {theme === "light" ? (
                    <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span className="hidden sm:inline">
                    {theme === "light" ? "Black glass" : "Light glass"}
                  </span>
                </button>
                <button
                  onClick={() => setNewChatOpen(true)}
                  className="rounded-full bg-[#1B1D22] px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-600 transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Ticket</span>
                </button>

                <button
                  onClick={() => {
                    setSearchOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  aria-label="Search workspace"
                  className="h-10 w-10 rounded-full bg-white/80 backdrop-blur-md border border-white/90 shadow-xs flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#181A1F] cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>

                <div className="relative">
                  <button
                    ref={notificationButtonRef}
                    onClick={() => {
                      const rect =
                        notificationButtonRef.current?.getBoundingClientRect();
                      if (rect) {
                        setNotificationPosition({
                          top: rect.bottom + 8,
                          right: Math.max(16, window.innerWidth - rect.right),
                        });
                      }
                      setNotifOpen((v) => !v);
                      setSearchOpen(false);
                    }}
                    aria-label="Notifications"
                    className="h-10 w-10 rounded-full bg-white/80 backdrop-blur-md border border-white/90 shadow-xs flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#181A1F] cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadNotifications > 0 && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white" />
                    )}
                  </button>

                  {notifOpen &&
                    typeof document !== "undefined" &&
                    createPortal(
                      <div
                        style={{
                          top: notificationPosition.top,
                          right: notificationPosition.right,
                        }}
                        className="fixed z-[9999] w-80 max-w-[calc(100vw-2rem)] rounded-[24px] border border-white/90 bg-white/95 backdrop-blur-xl p-4 shadow-2xl"
                      >
                      <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                        <span className="text-xs font-semibold text-[#181A1F]">
                          Alerts ({unreadNotifications} unread)
                        </span>
                        <button
                          onClick={handleMarkNotificationsRead}
                          className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {snapshot.notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.conversationId) {
                                openConversation(n.conversationId);
                              }
                            }}
                            className={cn(
                              "w-full text-left py-2.5 px-2 rounded-xl hover:bg-slate-50 cursor-pointer",
                              !n.isRead && "bg-indigo-50/50"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#181A1F]">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {n.description}
                            </p>
                          </button>
                        ))}
                      </div>
                      </div>,
                      document.body
                    )}
                </div>

                <button
                  onClick={() => setActiveTab("settings")}
                  title={snapshot.user.fullName}
                  className="cursor-pointer"
                >
                  <Avatar name={snapshot.user.fullName} size="md" />
                </button>
              </div>
            </header>

            {/* Non-blocking Error Banner */}
            {bannerError && (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50/90 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center justify-between gap-2">
                <span>{bannerError}</span>
                <button
                  onClick={() => setBannerError("")}
                  className="rounded-full p-1 hover:bg-rose-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Quick Global Search Dropdown */}
            {searchOpen && (
              <div className="mb-5 rounded-[24px] border border-white/90 bg-white/85 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={globalQuery}
                    onChange={(e) => setGlobalQuery(e.target.value)}
                    placeholder="Search customers, conversations, or help articles..."
                    className="flex-1 bg-transparent text-xs outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => setSearchOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {globalQuery.trim() && (
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-slate-400 mb-1.5">
                        Conversations
                      </div>
                      {globalResults.conversations.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            openConversation(c.id);
                            setSearchOpen(false);
                          }}
                          className="block w-full text-left py-1.5 px-2 rounded-xl hover:bg-slate-100/70 font-medium text-[#181A1F] truncate cursor-pointer"
                        >
                          {c.subject}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-slate-400 mb-1.5">
                        Customers
                      </div>
                      {globalResults.contacts.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setActiveTab("contacts");
                            setSearchOpen(false);
                          }}
                          className="block w-full text-left py-1.5 px-2 rounded-xl hover:bg-slate-100/70 font-medium text-[#181A1F] truncate cursor-pointer"
                        >
                          {c.fullName} · {c.company}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-slate-400 mb-1.5">
                        Knowledge Base
                      </div>
                      {globalResults.knowledge.map((k) => (
                        <button
                          key={k.id}
                          onClick={() => {
                            setActiveTab("knowledge");
                            setSearchOpen(false);
                          }}
                          className="block w-full text-left py-1.5 px-2 rounded-xl hover:bg-slate-100/70 font-medium text-[#181A1F] truncate cursor-pointer"
                        >
                          {k.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Active View */}
            {activeTab === "overview" && (
              <OverviewView
                snapshot={snapshot}
                onOpenConversation={openConversation}
                onNavigate={(tab) => setActiveTab(tab as NavKey)}
                onNewConversation={() => setNewChatOpen(true)}
              />
            )}
            {activeTab === "inbox" && (
              <InboxView
                snapshot={snapshot}
                selectedConversationId={selectedConvId}
                onSelectConversation={setSelectedConvId}
                onSnapshotUpdate={setSnapshot}
                onOpenNewModal={() => setNewChatOpen(true)}
              />
            )}
            {activeTab === "ai-agent" && (
              <AIAgentView
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
              />
            )}
            {activeTab === "knowledge" && (
              <KnowledgeBaseView
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
              />
            )}
            {activeTab === "contacts" && (
              <ContactsView
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
                onOpenConversation={openConversation}
              />
            )}
            {activeTab === "analytics" && <AnalyticsView snapshot={snapshot} />}
            {activeTab === "widget" && (
              <WidgetView snapshot={snapshot} onSnapshotUpdate={setSnapshot} />
            )}
            {activeTab === "integrations" && (
              <IntegrationsView
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
                onOpenWidgetStudio={() => setActiveTab("widget")}
              />
            )}
            {activeTab === "settings" && (
              <SettingsView
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
                onLogout={handleLogout}
              />
            )}
          </div>

          <footer className="mt-6 rounded-full border border-white/50 bg-white/34 backdrop-blur-md px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-800">
            <span>© 2026 ConversiQ. Developed by ASPRIQ.</span>
            <span>Admin Support Platform</span>
          </footer>
        </div>
      </div>

      {/* Admin Test / New Ticket Modal */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white/95 backdrop-blur-xl p-6 shadow-2xl border border-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-[#181A1F]">
                  Create Test Support Ticket
                </h3>
                <p className="text-[11px] text-slate-500">
                  Test how {snapshot.aiAgent.name} responds and routes tickets into Inbox.
                </p>
              </div>
              <button
                onClick={() => setNewChatOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateConversation} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Customer
                  </label>
                  <select
                    value={newContactId}
                    onChange={(e) => setNewContactId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  >
                    {snapshot.contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Channel
                  </label>
                  <select
                    value={newChannel}
                    onChange={(e) =>
                      setNewChannel(e.target.value as ConversationChannel)
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  >
                    <option value="widget">Website Widget</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                    <option value="slack">Slack</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Topic
                </label>
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g., Enterprise pricing or SAML setup"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Incoming Customer Question
                </label>
                <textarea
                  rows={3}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a sample customer question..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewChatOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingChat}
                  className="rounded-full bg-[#1B1D22] px-5 py-2 text-xs font-medium text-white hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
                >
                  {creatingChat && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
