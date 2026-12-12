export type UserRole = "Owner" | "Admin" | "Agent";

export type ConversationStatus =
  | "open"
  | "pending_human"
  | "ai_handled"
  | "resolved";

export type ConversationPriority = "low" | "normal" | "high" | "urgent";

export type ConversationChannel = "widget" | "whatsapp" | "email" | "slack";

export type ResponseTone =
  | "Professional"
  | "Friendly"
  | "Conversational"
  | "Formal";

export type ContactStatus = "Active" | "VIP" | "Lead" | "Inactive";

export type KnowledgeSourceType =
  | "manual"
  | "faq"
  | "qa_pair"
  | "document"
  | "url";

export type KnowledgeStatus = "processing" | "indexed" | "failed";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  avatarUrl?: string;
  jobTitle: string;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  jobTitle: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  businessEmail: string;
  websiteUrl: string;
  timezone: string;
  isDemo: boolean;
  notificationPrefs: {
    newConversation: boolean;
    unassignedAlert: boolean;
    humanHandover: boolean;
    soundEnabled: boolean;
  };
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  jobTitle: string;
  role: UserRole;
  status: "active" | "invited" | "offline";
  createdAt: string;
}

export interface Contact {
  id: string;
  workspaceId: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  avatarColor: string;
  status: ContactStatus;
  tags: string[];
  notes: string;
  totalConversations: number;
  lastInteractionAt: string;
  createdAt: string;
}

export interface MessageAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
}

export interface Message {
  id: string;
  workspaceId: string;
  conversationId: string;
  senderType: "customer" | "ai" | "agent" | "system";
  senderId?: string | null;
  senderName: string;
  body: string;
  isInternalNote: boolean;
  attachments: MessageAttachment[];
  metadata?: {
    confidence?: number;
    sourcesUsed?: string[];
    handoverTriggered?: boolean;
    mode?: "gemini" | "groq" | "openai" | "demo-rag";
  };
  createdAt: string;
}

export interface ConversationTag {
  id: string;
  workspaceId: string;
  conversationId: string;
  tag: string;
  color: string;
}

export interface ConversationAssignment {
  id: string;
  workspaceId: string;
  conversationId: string;
  assignedTo: string | null;
  assignedBy: string | null;
  reason?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  workspaceId: string;
  contactId: string;
  subject: string;
  channel: ConversationChannel;
  status: ConversationStatus;
  priority: ConversationPriority;
  assignedTo: string | null;
  aiPaused: boolean;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  firstResponseSeconds: number;
  resolutionSeconds: number | null;
  csatScore: number | null;
  tags: string[];
  createdAt: string;
}

export interface AIAgentConfig {
  id: string;
  workspaceId: string;
  name: string;
  avatarColor: string;
  welcomeMessage: string;
  systemInstructions: string;
  responseTone: ResponseTone;
  supportedLanguages: string[];
  enabled: boolean;
  handoverEnabled: boolean;
  confidenceThreshold: number;
  handoverMessage: string;
  businessInfo: string;
  updatedAt: string;
}

export interface KnowledgeSource {
  id: string;
  workspaceId: string;
  title: string;
  sourceType: KnowledgeSourceType;
  category: string;
  sourceUrl?: string;
  fileName?: string;
  content: string;
  question?: string;
  answer?: string;
  status: KnowledgeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeChunk {
  id: string;
  workspaceId: string;
  sourceId: string;
  chunkIndex: number;
  content: string;
  keywords: string[];
}

export interface IntegrationItem {
  id: string;
  workspaceId: string;
  provider:
    | "widget"
    | "whatsapp"
    | "slack"
    | "google_sheets"
    | "zapier"
    | "webhooks";
  name: string;
  description: string;
  connected: boolean;
  isDemo: boolean;
  config: Record<string, string>;
  updatedAt: string;
}

export interface WidgetConfiguration {
  id: string;
  workspaceId: string;
  primaryColor: string;
  chatbotName: string;
  welcomeMessage: string;
  greeting: string;
  position: "bottom-left" | "bottom-right";
  isOnline: boolean;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  type: "new_conversation" | "unassigned" | "human_handover" | "system";
  title: string;
  description: string;
  conversationId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsTimeseriesPoint {
  label: string;
  total: number;
  aiHandled: number;
  humanHandled: number;
  resolved: number;
  avgResponseSec: number;
  csat: number;
}

export interface WorkspaceSnapshot {
  user: SafeUser;
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  members: WorkspaceMember[];
  contacts: Contact[];
  conversations: Conversation[];
  messages: Message[];
  aiAgent: AIAgentConfig;
  knowledgeSources: KnowledgeSource[];
  knowledgeChunks: KnowledgeChunk[];
  integrations: IntegrationItem[];
  widgetConfig: WidgetConfiguration;
  notifications: NotificationItem[];
  aiCapabilities: {
    liveConfigured: boolean;
    activeProvider: "gemini" | "groq" | "openai" | "demo-rag";
    modeLabel: string;
    modelName: string;
    maskedKeyHint?: string;
  };
}
