import fs from "node:fs";
import path from "node:path";
import type {
  SafeUser,
  User,
  WorkspaceSnapshot,
} from "@/types/conversiq";
import { resolveAICredentials } from "./ai-secrets";
import { createSeedDatabase, type ConversiQDatabase } from "./seed-data";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "conversiq-store.json");

let memoryCache: ConversiQDatabase | null = null;

function migrateLegacyDemoData(db: ConversiQDatabase): boolean {
  let changed = false;
  const replacements: Array<[string, string]> = [
    ["Acme Technologies'", "aspriQ tech's"],
    ["Acme Technologies’", "aspriQ tech’s"],
    ["Acme Technologies", "aspriQ tech"],
    ["Acme Support AI", "aspriQ tech Support AI"],
    ["Dilan Carter", "Priyanshu"],
    ["acme-technologies", "aspriq-tech"],
    ["support@acmetech.io", "support@aspriq.io"],
    ["trust.acmetech.io", "trust.aspriq.io"],
    ["api.acmetech.io", "api.aspriq.io"],
    ["https://acmetech.io", "https://aspriq.io"],
    ["http://acmetech.io", "http://aspriq.io"],
  ];

  const replaceLegacyText = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(replaceLegacyText);
      return;
    }
    if (!value || typeof value !== "object") return;

    for (const [key, child] of Object.entries(value)) {
      if (typeof child === "string") {
        let updated = child;
        for (const [oldText, newText] of replacements) {
          updated = updated.replaceAll(oldText, newText);
        }
        if (updated !== child) {
          (value as Record<string, unknown>)[key] = updated;
          changed = true;
        }
      } else {
        replaceLegacyText(child);
      }
    }
  };

  replaceLegacyText(db);

  const demoUser = db.users.find((user) => user.id === "usr_dilan");
  if (demoUser && demoUser.fullName !== "Priyanshu") {
    demoUser.fullName = "Priyanshu";
    changed = true;
  }

  for (const member of db.workspaceMembers) {
    if (member.userId === "usr_dilan" && member.fullName !== "Priyanshu") {
      member.fullName = "Priyanshu";
      changed = true;
    }
  }

  const demoWorkspace = db.workspaces.find(
    (workspace) => workspace.id === "ws_acme_tech"
  );
  if (demoWorkspace) {
    const updates = {
      name: "aspriQ tech",
      slug: "aspriq-tech",
      businessEmail: "support@aspriq.io",
      websiteUrl: "https://aspriq.io",
    };
    for (const [key, value] of Object.entries(updates)) {
      if (demoWorkspace[key as keyof typeof demoWorkspace] !== value) {
        Object.assign(demoWorkspace, { [key]: value });
        changed = true;
      }
    }
  }

  return changed;
}

function ensureStoreFile(): ConversiQDatabase {
  if (memoryCache) return memoryCache;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      memoryCache = JSON.parse(raw) as ConversiQDatabase;
      if (migrateLegacyDemoData(memoryCache)) {
        persistDb(memoryCache);
      }
      return memoryCache;
    }
  } catch {
    // Re-seed if file was corrupted
  }

  const seeded = createSeedDatabase();
  persistDb(seeded);
  return seeded;
}

export function getDb(): ConversiQDatabase {
  return ensureStoreFile();
}

export function persistDb(db: ConversiQDatabase): void {
  memoryCache = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Ignore write failure in read-only environments; memoryCache still stays updated
  }
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    jobTitle: user.jobTitle,
    createdAt: user.createdAt,
  };
}

export function getWorkspaceSnapshot(
  userId: string,
  requestedWorkspaceId?: string
): WorkspaceSnapshot | null {
  const db = getDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;

  const memberships = db.workspaceMembers.filter((m) => m.userId === userId);
  const memberWorkspaceIds = new Set(memberships.map((m) => m.workspaceId));
  const workspaces = db.workspaces.filter((w) => memberWorkspaceIds.has(w.id));

  if (workspaces.length === 0) return null;

  const activeWorkspace =
    workspaces.find((w) => w.id === requestedWorkspaceId) || workspaces[0];
  const wsId = activeWorkspace.id;

  const aiAgent = db.aiAgents.find((a) => a.workspaceId === wsId) || {
    id: `ai_${wsId}`,
    workspaceId: wsId,
    name: "Aria AI",
    avatarColor: "#4F46E5",
    welcomeMessage: `Hi! Welcome to ${activeWorkspace.name}. How can I help today?`,
    systemInstructions:
      "Answer strictly from the Knowledge Base. Escalate uncertain requests to human support.",
    responseTone: "Professional",
    supportedLanguages: ["English"],
    enabled: true,
    handoverEnabled: true,
    confidenceThreshold: 0.55,
    handoverMessage:
      "Routing your conversation to a human support specialist now.",
    businessInfo: `${activeWorkspace.name} customer support workspace.`,
    updatedAt: new Date().toISOString(),
  };

  const widgetConfig = db.widgetConfigs.find((w) => w.workspaceId === wsId) || {
    id: `wdg_${wsId}`,
    workspaceId: wsId,
    primaryColor: "#4F46E5",
    chatbotName: `${activeWorkspace.name} AI`,
    welcomeMessage: "Hi there! How can we help you today?",
    greeting: "Typically replies in under a minute",
    position: "bottom-right",
    isOnline: true,
    updatedAt: new Date().toISOString(),
  };

  const aiCreds = resolveAICredentials(wsId);

  return {
    user: toSafeUser(user),
    workspaces,
    activeWorkspace,
    members: db.workspaceMembers.filter((m) => m.workspaceId === wsId),
    contacts: db.contacts
      .filter((c) => c.workspaceId === wsId)
      .sort(
        (a, b) =>
          new Date(b.lastInteractionAt).getTime() -
          new Date(a.lastInteractionAt).getTime()
      ),
    conversations: db.conversations
      .filter((c) => c.workspaceId === wsId)
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime()
      ),
    messages: db.messages
      .filter((m) => m.workspaceId === wsId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      ),
    aiAgent,
    knowledgeSources: db.knowledgeSources
      .filter((k) => k.workspaceId === wsId)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    knowledgeChunks: db.knowledgeChunks.filter((c) => c.workspaceId === wsId),
    integrations: db.integrations.filter((i) => i.workspaceId === wsId),
    widgetConfig,
    notifications: db.notifications
      .filter((n) => n.workspaceId === wsId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    aiCapabilities: {
      liveConfigured: aiCreds.provider !== "demo-rag",
      activeProvider: aiCreds.provider,
      modeLabel: aiCreds.modeLabel,
      modelName: aiCreds.modelName,
      maskedKeyHint: aiCreds.maskedKeyHint,
    },
  };
}
