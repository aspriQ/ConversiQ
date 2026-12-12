import type {
  AIAgentConfig,
  Contact,
  Conversation,
  ConversationAssignment,
  IntegrationItem,
  KnowledgeChunk,
  KnowledgeSource,
  Message,
  NotificationItem,
  User,
  WidgetConfiguration,
  Workspace,
  WorkspaceMember,
} from "@/types/conversiq";
import { hashPassword } from "./auth";

export interface ConversiQDatabase {
  users: User[];
  workspaces: Workspace[];
  workspaceMembers: WorkspaceMember[];
  contacts: Contact[];
  conversations: Conversation[];
  messages: Message[];
  aiAgents: AIAgentConfig[];
  knowledgeSources: KnowledgeSource[];
  knowledgeChunks: KnowledgeChunk[];
  conversationAssignments: ConversationAssignment[];
  integrations: IntegrationItem[];
  widgetConfigs: WidgetConfiguration[];
  notifications: NotificationItem[];
  resetTokens: Record<string, { email: string; expiresAt: number }>;
}

const minutesAgo = (m: number) =>
  new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d: number) =>
  new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

export function chunkText(
  workspaceId: string,
  sourceId: string,
  text: string
): KnowledgeChunk[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const paragraphs = cleaned
    .split(/\n{2,}|(?<=[.?!])\s+(?=[A-Z])/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: KnowledgeChunk[] = [];
  let buffer = "";
  let idx = 0;

  for (const para of paragraphs) {
    if ((buffer + " " + para).length > 360 && buffer.length > 0) {
      chunks.push({
        id: `chk_${sourceId}_${idx}`,
        workspaceId,
        sourceId,
        chunkIndex: idx,
        content: buffer.trim(),
        keywords: extractKeywords(buffer),
      });
      idx += 1;
      buffer = para;
    } else {
      buffer = buffer ? `${buffer} ${para}` : para;
    }
  }

  if (buffer.trim()) {
    chunks.push({
      id: `chk_${sourceId}_${idx}`,
      workspaceId,
      sourceId,
      chunkIndex: idx,
      content: buffer.trim(),
      keywords: extractKeywords(buffer),
    });
  }

  return chunks;
}

export function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "from",
    "your",
    "are",
    "you",
    "can",
    "have",
    "not",
    "will",
    "all",
    "our",
    "per",
    "any",
    "how",
    "what",
    "when",
    "where",
    "who",
    "which",
    "into",
    "about",
    "does",
    "use",
    "using",
  ]);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  return Array.from(new Set(words)).slice(0, 18);
}

export function createSeedDatabase(): ConversiQDatabase {
  const demoPasswordHash = hashPassword("DemoPass123!");

  const users: User[] = [
    {
      id: "usr_dilan",
      email: "dilan@acmetech.io",
      passwordHash: demoPasswordHash,
      fullName: "Dilan Carter",
      jobTitle: "Head of Customer Support",
      createdAt: daysAgo(120),
    },
    {
      id: "usr_elena",
      email: "elena@acmetech.io",
      passwordHash: demoPasswordHash,
      fullName: "Elena Rostova",
      jobTitle: "Senior Support Engineer",
      createdAt: daysAgo(105),
    },
    {
      id: "usr_marcus",
      email: "marcus@acmetech.io",
      passwordHash: demoPasswordHash,
      fullName: "Marcus Vance",
      jobTitle: "Customer Success Lead",
      createdAt: daysAgo(90),
    },
    {
      id: "usr_priya",
      email: "priya@acmetech.io",
      passwordHash: demoPasswordHash,
      fullName: "Priya Nair",
      jobTitle: "Technical Solutions Agent",
      createdAt: daysAgo(60),
    },
  ];

  const wsAcme = "ws_acme_tech";
  const wsAspriq = "ws_aspriq_cloud";

  const workspaces: Workspace[] = [
    {
      id: wsAcme,
      name: "Acme Technologies",
      slug: "acme-technologies",
      businessEmail: "support@acmetech.io",
      websiteUrl: "https://acmetech.io",
      timezone: "America/New_York",
      isDemo: true,
      notificationPrefs: {
        newConversation: true,
        unassignedAlert: true,
        humanHandover: true,
        soundEnabled: true,
      },
      createdAt: daysAgo(120),
    },
    {
      id: wsAspriq,
      name: "ASPRIQ Cloud",
      slug: "aspriq-cloud",
      businessEmail: "care@aspriq.io",
      websiteUrl: "https://aspriq.io",
      timezone: "UTC",
      isDemo: true,
      notificationPrefs: {
        newConversation: true,
        unassignedAlert: false,
        humanHandover: true,
        soundEnabled: false,
      },
      createdAt: daysAgo(45),
    },
  ];

  const workspaceMembers: WorkspaceMember[] = [
    {
      id: "mem_1",
      workspaceId: wsAcme,
      userId: "usr_dilan",
      fullName: "Dilan Carter",
      email: "dilan@acmetech.io",
      jobTitle: "Head of Customer Support",
      role: "Owner",
      status: "active",
      createdAt: daysAgo(120),
    },
    {
      id: "mem_2",
      workspaceId: wsAcme,
      userId: "usr_elena",
      fullName: "Elena Rostova",
      email: "elena@acmetech.io",
      jobTitle: "Senior Support Engineer",
      role: "Admin",
      status: "active",
      createdAt: daysAgo(105),
    },
    {
      id: "mem_3",
      workspaceId: wsAcme,
      userId: "usr_marcus",
      fullName: "Marcus Vance",
      email: "marcus@acmetech.io",
      jobTitle: "Customer Success Lead",
      role: "Agent",
      status: "active",
      createdAt: daysAgo(90),
    },
    {
      id: "mem_4",
      workspaceId: wsAcme,
      userId: "usr_priya",
      fullName: "Priya Nair",
      email: "priya@acmetech.io",
      jobTitle: "Technical Solutions Agent",
      role: "Agent",
      status: "offline",
      createdAt: daysAgo(60),
    },
    {
      id: "mem_5",
      workspaceId: wsAspriq,
      userId: "usr_dilan",
      fullName: "Dilan Carter",
      email: "dilan@acmetech.io",
      jobTitle: "Head of Customer Support",
      role: "Owner",
      status: "active",
      createdAt: daysAgo(45),
    },
  ];

  const avatarPalette = [
    "#4F46E5",
    "#1E1F23",
    "#6366F1",
    "#0F766E",
    "#7C3AED",
    "#2563EB",
    "#374151",
    "#9333EA",
  ];

  const rawContacts: Array<
    [string, string, string, string, Contact["status"], string[], string, number, string]
  > = [
    ["Sophia Martinez", "sophia.martinez@northstar.io", "+1 (415) 890-2341", "Northstar Labs", "VIP", ["Enterprise", "SSO"], "Enterprise annual customer on Growth SLA.", 6, minutesAgo(8)],
    ["Liam O'Connor", "liam@velocityops.co", "+1 (212) 640-9812", "VelocityOps", "Active", ["Billing", "API"], "Uses webhook sync heavily.", 4, minutesAgo(19)],
    ["Aisha Patel", "aisha.patel@finbridge.com", "+44 20 7946 0821", "FinBridge UK", "VIP", ["Enterprise", "Compliance"], "SOC2 report requested during onboarding.", 8, minutesAgo(32)],
    ["Noah Takahashi", "noah@kinetix.jp", "+81 3-5550-1924", "Kinetix Cloud", "Active", ["SDK", "Onboarding"], "Integrating React SDK.", 3, minutesAgo(47)],
    ["Clara Lindqvist", "clara@nordicpay.se", "+46 8 501 244 10", "NordicPay", "VIP", ["Enterprise", "Priority"], "Dedicated Slack bridge enabled.", 5, hoursAgo(1.5)],
    ["Devon Brooks", "devon.brooks@harborhq.com", "+1 (312) 555-0194", "Harbor HQ", "Active", ["Billing"], "Evaluated annual discount options.", 2, hoursAgo(2.2)],
    ["Mei-Ling Zhou", "meiling@orbitdata.ai", "+1 (650) 412-8873", "OrbitData AI", "Lead", ["Trial", "Pricing"], "14-day Pro trial active until Dec 22.", 2, hoursAgo(3)],
    ["Rafael Silva", "rafael@latamcommerce.br", "+55 11 98420-1122", "LatamCommerce", "Active", ["WhatsApp", "Support"], "Testing WhatsApp routing.", 4, hoursAgo(4)],
    ["Hannah Abbott", "hannah@vervehealth.org", "+1 (617) 390-4419", "Verve Health", "VIP", ["HIPAA", "Enterprise"], "Requires BAA addendum.", 7, hoursAgo(5)],
    ["Julian Meyer", "julian@stahlwerk.de", "+49 30 2555 8812", "Stahlwerk Digital", "Active", ["API", "Rate-Limit"], "Asked about 10k req/min burst quota.", 3, hoursAgo(6)],
    ["Zara Al-Mansoor", "zara@crescentventures.ae", "+971 4 512 9080", "Crescent Ventures", "Lead", ["Demo", "Enterprise"], "Booked executive walkthrough.", 1, hoursAgo(8)],
    ["Ethan Wright", "ethan@cloudloom.io", "+1 (512) 774-0291", "CloudLoom", "Active", ["Refund", "Billing"], "Duplicate invoice inquiry resolved.", 3, hoursAgo(11)],
    ["Nadia Kowalski", "nadia@polarisretail.pl", "+48 22 490 7731", "Polaris Retail", "Active", ["Widget", "Localization"], "Polish & English widget setup.", 2, hoursAgo(16)],
    ["Carlos Mendez", "carlos@solarisenergy.mx", "+52 55 4160 3310", "Solaris Energy", "Active", ["Onboarding"], "Completed DNS verification.", 2, daysAgo(1)],
    ["Grace Kim", "grace.kim@studiopulse.kr", "+82 2-6004-7712", "StudioPulse", "VIP", ["Design", "API"], "Runs 3 sub-workspaces.", 5, daysAgo(1.4)],
    ["Oliver Bennett", "oliver@thameslogistics.co.uk", "+44 20 7946 0199", "Thames Logistics", "Inactive", ["Legacy"], "Paused subscription for Q1.", 4, daysAgo(3)],
    ["Isabella Rossi", "isabella@milanoatelier.it", "+39 02 8974 1120", "Milano Atelier", "Active", ["Widget"], "Customized bottom-left launcher.", 2, daysAgo(2)],
    ["Samuel Mensah", "samuel@accrafintech.gh", "+233 30 274 8890", "Accra FinTech", "Lead", ["Trial", "Security"], "Checking SAML SSO compatibility.", 1, daysAgo(2.5)],
    ["Chloe Dubois", "chloe@lumiere.fr", "+33 1 86 95 44 20", "Lumiere Studio", "Active", ["FAQ", "AI"], "Uploaded 18 help center PDFs.", 3, daysAgo(4)],
    ["Benjamin Foster", "ben@redwoodbio.com", "+1 (404) 881-2905", "Redwood Bio", "Inactive", ["Archive"], "Migrated to parent account.", 2, daysAgo(7)],
  ];

  const contacts: Contact[] = rawContacts.map((c, idx) => ({
    id: `cnt_${idx + 1}`,
    workspaceId: wsAcme,
    fullName: c[0],
    email: c[1],
    phone: c[2],
    company: c[3],
    avatarColor: avatarPalette[idx % avatarPalette.length],
    status: c[4],
    tags: c[5],
    notes: c[6],
    totalConversations: c[7],
    lastInteractionAt: c[8],
    createdAt: daysAgo(60 - idx * 2),
  }));

  // Add 3 isolated contacts for second workspace so workspace switch shows real isolation
  contacts.push(
    {
      id: "cnt_aspriq_1",
      workspaceId: wsAspriq,
      fullName: "Vikram Sethi",
      email: "vikram@aspriq-client.com",
      phone: "+91 98201 44120",
      company: "Sethi Logistics",
      avatarColor: "#4F46E5",
      status: "VIP",
      tags: ["Cloud", "Enterprise"],
      notes: "Primary contact for ASPRIQ Cloud Enterprise.",
      totalConversations: 3,
      lastInteractionAt: minutesAgo(25),
      createdAt: daysAgo(15),
    },
    {
      id: "cnt_aspriq_2",
      workspaceId: wsAspriq,
      fullName: "Laura Chen",
      email: "laura@apexmedia.sg",
      phone: "+65 6789 2211",
      company: "Apex Media SG",
      avatarColor: "#1E1F23",
      status: "Active",
      tags: ["API"],
      notes: "Testing multi-region latency.",
      totalConversations: 1,
      lastInteractionAt: hoursAgo(4),
      createdAt: daysAgo(10),
    }
  );

  const conversations: Conversation[] = [
    {
      id: "conv_1",
      workspaceId: wsAcme,
      contactId: "cnt_1",
      subject: "SAML SSO metadata certificate renewal",
      channel: "widget",
      status: "pending_human",
      priority: "urgent",
      assignedTo: null,
      aiPaused: true,
      unreadCount: 2,
      lastMessagePreview: "Can a security engineer verify our new Okta IdP XML today?",
      lastMessageAt: minutesAgo(8),
      firstResponseSeconds: 18,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["Enterprise", "SSO"],
      createdAt: minutesAgo(24),
    },
    {
      id: "conv_2",
      workspaceId: wsAcme,
      contactId: "cnt_2",
      subject: "Webhook retry policy & signature verification",
      channel: "widget",
      status: "open",
      priority: "high",
      assignedTo: "usr_dilan",
      aiPaused: true,
      unreadCount: 1,
      lastMessagePreview: "Got it, I'll check the X-Acme-Signature header on our staging endpoint.",
      lastMessageAt: minutesAgo(19),
      firstResponseSeconds: 34,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["API", "Webhooks"],
      createdAt: hoursAgo(1.2),
    },
    {
      id: "conv_3",
      workspaceId: wsAcme,
      contactId: "cnt_3",
      subject: "SOC2 Type II & GDPR DPA download",
      channel: "email",
      status: "ai_handled",
      priority: "normal",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Aria AI shared the Trust Portal link and DPA instructions.",
      lastMessageAt: minutesAgo(32),
      firstResponseSeconds: 4,
      resolutionSeconds: null,
      csatScore: 5,
      tags: ["Compliance", "Security"],
      createdAt: hoursAgo(1.8),
    },
    {
      id: "conv_4",
      workspaceId: wsAcme,
      contactId: "cnt_4",
      subject: "React SDK TypeScript strict mode warning",
      channel: "widget",
      status: "open",
      priority: "normal",
      assignedTo: "usr_elena",
      aiPaused: true,
      unreadCount: 1,
      lastMessagePreview: "Passing workspaceId directly fixed initialization, thanks!",
      lastMessageAt: minutesAgo(47),
      firstResponseSeconds: 29,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["SDK", "Onboarding"],
      createdAt: hoursAgo(2.4),
    },
    {
      id: "conv_5",
      workspaceId: wsAcme,
      contactId: "cnt_5",
      subject: "Adding 15 additional agent seats to Enterprise plan",
      channel: "slack",
      status: "pending_human",
      priority: "high",
      assignedTo: "usr_marcus",
      aiPaused: true,
      unreadCount: 1,
      lastMessagePreview: "Please confirm prorated pricing for 15 seats starting Monday.",
      lastMessageAt: hoursAgo(1.5),
      firstResponseSeconds: 41,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["Enterprise", "Billing"],
      createdAt: hoursAgo(3.1),
    },
    {
      id: "conv_6",
      workspaceId: wsAcme,
      contactId: "cnt_6",
      subject: "Annual billing cycle switch & invoice PDF",
      channel: "widget",
      status: "resolved",
      priority: "normal",
      assignedTo: "usr_dilan",
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Annual switch confirmed — 20% discount applied to next cycle.",
      lastMessageAt: hoursAgo(2.2),
      firstResponseSeconds: 12,
      resolutionSeconds: 420,
      csatScore: 5,
      tags: ["Billing"],
      createdAt: hoursAgo(4.5),
    },
    {
      id: "conv_7",
      workspaceId: wsAcme,
      contactId: "cnt_7",
      subject: "Pro plan AI conversation quota question",
      channel: "widget",
      status: "ai_handled",
      priority: "low",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Pro includes 10,000 AI-resolved conversations per month.",
      lastMessageAt: hoursAgo(3),
      firstResponseSeconds: 3,
      resolutionSeconds: 95,
      csatScore: 5,
      tags: ["Pricing", "Trial"],
      createdAt: hoursAgo(3.5),
    },
    {
      id: "conv_8",
      workspaceId: wsAcme,
      contactId: "cnt_8",
      subject: "WhatsApp Business template approval status",
      channel: "whatsapp",
      status: "open",
      priority: "normal",
      assignedTo: "usr_elena",
      aiPaused: true,
      unreadCount: 0,
      lastMessagePreview: "Meta approved the order_update_v2 template just now.",
      lastMessageAt: hoursAgo(4),
      firstResponseSeconds: 55,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["WhatsApp"],
      createdAt: hoursAgo(6),
    },
    {
      id: "conv_9",
      workspaceId: wsAcme,
      contactId: "cnt_9",
      subject: "HIPAA BAA execution & data residency",
      channel: "email",
      status: "pending_human",
      priority: "urgent",
      assignedTo: null,
      aiPaused: true,
      unreadCount: 2,
      lastMessagePreview: "Need legal countersignature before Monday security review.",
      lastMessageAt: hoursAgo(5),
      firstResponseSeconds: 22,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["HIPAA", "Enterprise"],
      createdAt: hoursAgo(7),
    },
    {
      id: "conv_10",
      workspaceId: wsAcme,
      contactId: "cnt_10",
      subject: "API rate limit increase for bulk sync",
      channel: "widget",
      status: "ai_handled",
      priority: "normal",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Growth plan supports 1,200 req/min; Enterprise scales to 10,000 req/min.",
      lastMessageAt: hoursAgo(6),
      firstResponseSeconds: 4,
      resolutionSeconds: 110,
      csatScore: 4,
      tags: ["API", "Rate-Limit"],
      createdAt: hoursAgo(6.5),
    },
    {
      id: "conv_11",
      workspaceId: wsAcme,
      contactId: "cnt_11",
      subject: "Executive demo request for 40-seat support team",
      channel: "widget",
      status: "open",
      priority: "high",
      assignedTo: "usr_marcus",
      aiPaused: true,
      unreadCount: 1,
      lastMessagePreview: "Thursday at 10:00 AM EST works great for our VP of CX.",
      lastMessageAt: hoursAgo(8),
      firstResponseSeconds: 48,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["Demo", "Enterprise"],
      createdAt: hoursAgo(12),
    },
    {
      id: "conv_12",
      workspaceId: wsAcme,
      contactId: "cnt_12",
      subject: "Refund for duplicate October charge",
      channel: "email",
      status: "resolved",
      priority: "high",
      assignedTo: "usr_dilan",
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Refund of $149.00 processed back to Visa ending 4421.",
      lastMessageAt: hoursAgo(11),
      firstResponseSeconds: 65,
      resolutionSeconds: 680,
      csatScore: 5,
      tags: ["Refund", "Billing"],
      createdAt: hoursAgo(16),
    },
    {
      id: "conv_13",
      workspaceId: wsAcme,
      contactId: "cnt_13",
      subject: "Widget language detection for Polish visitors",
      channel: "widget",
      status: "resolved",
      priority: "low",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Auto-detect language is live and tested on acme-pl store.",
      lastMessageAt: hoursAgo(16),
      firstResponseSeconds: 5,
      resolutionSeconds: 150,
      csatScore: 5,
      tags: ["Widget", "Localization"],
      createdAt: hoursAgo(19),
    },
    {
      id: "conv_14",
      workspaceId: wsAcme,
      contactId: "cnt_14",
      subject: "Custom domain CNAME verification stuck",
      channel: "widget",
      status: "resolved",
      priority: "normal",
      assignedTo: "usr_priya",
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "CNAME propagated cleanly and SSL certificate is active.",
      lastMessageAt: daysAgo(1),
      firstResponseSeconds: 38,
      resolutionSeconds: 540,
      csatScore: 5,
      tags: ["Onboarding"],
      createdAt: daysAgo(1.2),
    },
    {
      id: "conv_15",
      workspaceId: wsAcme,
      contactId: "cnt_15",
      subject: "Multi-workspace role permissions overview",
      channel: "slack",
      status: "ai_handled",
      priority: "normal",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Aria AI outlined Owner, Admin, and Agent permission scopes.",
      lastMessageAt: daysAgo(1.4),
      firstResponseSeconds: 3,
      resolutionSeconds: 80,
      csatScore: 5,
      tags: ["Security"],
      createdAt: daysAgo(1.5),
    },
    {
      id: "conv_16",
      workspaceId: wsAcme,
      contactId: "cnt_17",
      subject: "Moving chat widget launcher to bottom-left",
      channel: "widget",
      status: "resolved",
      priority: "low",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Updated widget configuration position to bottom-left.",
      lastMessageAt: daysAgo(2),
      firstResponseSeconds: 4,
      resolutionSeconds: 70,
      csatScore: 5,
      tags: ["Widget"],
      createdAt: daysAgo(2.1),
    },
    {
      id: "conv_17",
      workspaceId: wsAcme,
      contactId: "cnt_19",
      subject: "Knowledge Base PDF chunking limit",
      channel: "widget",
      status: "resolved",
      priority: "normal",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Up to 25 MB per PDF and 500 sources on Growth plan.",
      lastMessageAt: daysAgo(3),
      firstResponseSeconds: 3,
      resolutionSeconds: 60,
      csatScore: 4,
      tags: ["AI", "Knowledge"],
      createdAt: daysAgo(3.2),
    },
    {
      id: "conv_18",
      workspaceId: wsAcme,
      contactId: "cnt_18",
      subject: "14-day refund policy for annual subscriptions",
      channel: "widget",
      status: "ai_handled",
      priority: "low",
      assignedTo: null,
      aiPaused: false,
      unreadCount: 0,
      lastMessagePreview: "Acme Technologies offers a full 14-day money-back guarantee.",
      lastMessageAt: daysAgo(2.5),
      firstResponseSeconds: 3,
      resolutionSeconds: 65,
      csatScore: 5,
      tags: ["Refund", "Pricing"],
      createdAt: daysAgo(2.6),
    },
    // Second workspace isolated conversation
    {
      id: "conv_aspriq_1",
      workspaceId: wsAspriq,
      contactId: "cnt_aspriq_1",
      subject: "ASPRIQ Cloud dedicated VPC peering",
      channel: "widget",
      status: "open",
      priority: "high",
      assignedTo: "usr_dilan",
      aiPaused: true,
      unreadCount: 1,
      lastMessagePreview: "Sharing AWS account ID for peering approval.",
      lastMessageAt: minutesAgo(25),
      firstResponseSeconds: 20,
      resolutionSeconds: null,
      csatScore: null,
      tags: ["Cloud", "Enterprise"],
      createdAt: hoursAgo(2),
    },
  ];

  const messages: Message[] = [
    // conv_1 (Pending Human Handover)
    {
      id: "msg_1_1",
      workspaceId: wsAcme,
      conversationId: "conv_1",
      senderType: "customer",
      senderName: "Sophia Martinez",
      body: "Hi, our Okta SAML certificate expires Friday. Where do I upload the new IdP XML metadata?",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(24),
    },
    {
      id: "msg_1_2",
      workspaceId: wsAcme,
      conversationId: "conv_1",
      senderType: "ai",
      senderName: "Aria AI",
      body: "Hi Sophia! You can upload updated SAML 2.0 metadata under Settings → Security → Single Sign-On. Both Okta and Azure AD XML files are supported with zero downtime during rotation.",
      isInternalNote: false,
      attachments: [],
      metadata: {
        confidence: 0.91,
        sourcesUsed: ["SSO & Enterprise Authentication"],
        mode: "demo-rag",
      },
      createdAt: minutesAgo(23),
    },
    {
      id: "msg_1_3",
      workspaceId: wsAcme,
      conversationId: "conv_1",
      senderType: "customer",
      senderName: "Sophia Martinez",
      body: "Thanks! Can a security engineer verify our new Okta IdP XML today? I want someone on your team to validate our custom ACS claim mapping before we cut over.",
      isInternalNote: false,
      attachments: [
        {
          id: "att_1",
          name: "northstar-okta-metadata.xml",
          size: "14 KB",
          type: "application/xml",
        },
      ],
      createdAt: minutesAgo(10),
    },
    {
      id: "msg_1_4",
      workspaceId: wsAcme,
      conversationId: "conv_1",
      senderType: "system",
      senderName: "Handover Router",
      body: "AI paused — Customer requested human security verification. Escalated to Human Support Queue.",
      isInternalNote: false,
      attachments: [],
      metadata: { handoverTriggered: true },
      createdAt: minutesAgo(9),
    },
    {
      id: "msg_1_5",
      workspaceId: wsAcme,
      conversationId: "conv_1",
      senderType: "customer",
      senderName: "Sophia Martinez",
      body: "Can a security engineer verify our new Okta IdP XML today?",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(8),
    },

    // conv_2 (Assigned to Dilan)
    {
      id: "msg_2_1",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      senderType: "customer",
      senderName: "Liam O'Connor",
      body: "Hey team, how does Acme Technologies retry failed webhook deliveries, and which header carries the HMAC signature?",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(1.2),
    },
    {
      id: "msg_2_2",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      senderType: "ai",
      senderName: "Aria AI",
      body: "Hi Liam! Webhooks retry with exponential backoff up to 5 times over 24 hours. Each payload includes an `X-Acme-Signature` SHA-256 HMAC header signed with your workspace webhook secret.",
      isInternalNote: false,
      attachments: [],
      metadata: {
        confidence: 0.94,
        sourcesUsed: ["API & Webhook Architecture"],
        mode: "demo-rag",
      },
      createdAt: hoursAgo(1.18),
    },
    {
      id: "msg_2_3",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      senderType: "agent",
      senderId: "usr_dilan",
      senderName: "Dilan Carter",
      body: "Verified your staging webhook logs, Liam — your endpoint returned 401 because it parsed JSON before verifying the raw request body.",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(35),
    },
    {
      id: "msg_2_4",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      senderType: "agent",
      senderId: "usr_dilan",
      senderName: "Dilan Carter",
      body: "Internal note: VelocityOps is upgrading to Enterprise API tier next month. Keep priority elevated.",
      isInternalNote: true,
      attachments: [],
      createdAt: minutesAgo(30),
    },
    {
      id: "msg_2_5",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      senderType: "customer",
      senderName: "Liam O'Connor",
      body: "Got it, I'll check the X-Acme-Signature header on our staging endpoint.",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(19),
    },

    // conv_3 (AI Handled)
    {
      id: "msg_3_1",
      workspaceId: wsAcme,
      conversationId: "conv_3",
      senderType: "customer",
      senderName: "Aisha Patel",
      body: "Where can our compliance team download your latest SOC2 Type II report and GDPR DPA?",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(1.8),
    },
    {
      id: "msg_3_2",
      workspaceId: wsAcme,
      conversationId: "conv_3",
      senderType: "ai",
      senderName: "Aria AI",
      body: "Hello Aisha! Acme Technologies is SOC2 Type II certified and GDPR compliant. You can access our audited SOC2 report and execute our standard GDPR DPA directly from trust.acmetech.io using your corporate email.",
      isInternalNote: false,
      attachments: [],
      metadata: {
        confidence: 0.96,
        sourcesUsed: ["Security, SOC2 & GDPR Compliance"],
        mode: "demo-rag",
      },
      createdAt: minutesAgo(32),
    },

    // conv_4
    {
      id: "msg_4_1",
      workspaceId: wsAcme,
      conversationId: "conv_4",
      senderType: "customer",
      senderName: "Noah Takahashi",
      body: "We're getting a TypeScript strict check error when initializing the Acme React SDK without workspaceId.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(2.4),
    },
    {
      id: "msg_4_2",
      workspaceId: wsAcme,
      conversationId: "conv_4",
      senderType: "agent",
      senderId: "usr_elena",
      senderName: "Elena Rostova",
      body: "Hi Noah! `workspaceId` is a required prop in `@acmetech/sdk` v2.4+. Pass `<AcmeProvider workspaceId=\"ws_...\">` at your app root.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(1.2),
    },
    {
      id: "msg_4_3",
      workspaceId: wsAcme,
      conversationId: "conv_4",
      senderType: "customer",
      senderName: "Noah Takahashi",
      body: "Passing workspaceId directly fixed initialization, thanks!",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(47),
    },

    // conv_5
    {
      id: "msg_5_1",
      workspaceId: wsAcme,
      conversationId: "conv_5",
      senderType: "customer",
      senderName: "Clara Lindqvist",
      body: "Please confirm prorated pricing for 15 seats starting Monday.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(1.5),
    },

    // conv_6
    {
      id: "msg_6_1",
      workspaceId: wsAcme,
      conversationId: "conv_6",
      senderType: "customer",
      senderName: "Devon Brooks",
      body: "Can we switch our monthly Growth plan to annual billing and get a 20% discount?",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(4.5),
    },
    {
      id: "msg_6_2",
      workspaceId: wsAcme,
      conversationId: "conv_6",
      senderType: "agent",
      senderId: "usr_dilan",
      senderName: "Dilan Carter",
      body: "Annual switch confirmed — 20% discount applied to next cycle.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(2.2),
    },

    // conv_7
    {
      id: "msg_7_1",
      workspaceId: wsAcme,
      conversationId: "conv_7",
      senderType: "customer",
      senderName: "Mei-Ling Zhou",
      body: "How many AI conversations are included in the Pro plan?",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(3.5),
    },
    {
      id: "msg_7_2",
      workspaceId: wsAcme,
      conversationId: "conv_7",
      senderType: "ai",
      senderName: "Aria AI",
      body: "Pro includes 10,000 AI-resolved conversations per month, unlimited knowledge base entries, and 10 human agent seats at $149/month.",
      isInternalNote: false,
      attachments: [],
      metadata: {
        confidence: 0.95,
        sourcesUsed: ["Pricing Plans & Quotas"],
        mode: "demo-rag",
      },
      createdAt: hoursAgo(3),
    },

    // conv_9
    {
      id: "msg_9_1",
      workspaceId: wsAcme,
      conversationId: "conv_9",
      senderType: "customer",
      senderName: "Hannah Abbott",
      body: "Need legal countersignature on our HIPAA BAA before Monday security review.",
      isInternalNote: false,
      attachments: [
        {
          id: "att_2",
          name: "verve-hipaa-baa.pdf",
          size: "420 KB",
          type: "application/pdf",
        },
      ],
      createdAt: hoursAgo(5),
    },
    {
      id: "msg_9_2",
      workspaceId: wsAcme,
      conversationId: "conv_9",
      senderType: "system",
      senderName: "Handover Router",
      body: "Escalated to Human Support — Custom legal BAA execution requires Account Executive / Admin sign-off.",
      isInternalNote: false,
      attachments: [],
      metadata: { handoverTriggered: true },
      createdAt: hoursAgo(4.9),
    },

    // conv_12
    {
      id: "msg_12_1",
      workspaceId: wsAcme,
      conversationId: "conv_12",
      senderType: "customer",
      senderName: "Ethan Wright",
      body: "I see two $149 charges on my corporate card for October.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(16),
    },
    {
      id: "msg_12_2",
      workspaceId: wsAcme,
      conversationId: "conv_12",
      senderType: "agent",
      senderId: "usr_dilan",
      senderName: "Dilan Carter",
      body: "Refund of $149.00 processed back to Visa ending 4421. It will settle within 3–5 business days.",
      isInternalNote: false,
      attachments: [],
      createdAt: hoursAgo(11),
    },

    // Second workspace message
    {
      id: "msg_aspriq_1",
      workspaceId: wsAspriq,
      conversationId: "conv_aspriq_1",
      senderType: "customer",
      senderName: "Vikram Sethi",
      body: "Sharing AWS account ID for peering approval.",
      isInternalNote: false,
      attachments: [],
      createdAt: minutesAgo(25),
    },
  ];

  const aiAgents: AIAgentConfig[] = [
    {
      id: "ai_acme",
      workspaceId: wsAcme,
      name: "Aria AI",
      avatarColor: "#4F46E5",
      welcomeMessage:
        "Hi there! I'm Aria, Acme Technologies' AI support specialist. Ask me about plans, APIs, SSO, billing, or onboarding.",
      systemInstructions:
        "Answer customer questions strictly using Acme Technologies' verified Knowledge Base and Business Information. Never invent pricing, SLA percentages, or legal terms. If a user requests a human agent, legal contract review, or asks a question outside available knowledge, trigger human handover politely.",
      responseTone: "Professional",
      supportedLanguages: ["English", "Spanish", "German", "French"],
      enabled: true,
      handoverEnabled: true,
      confidenceThreshold: 0.55,
      handoverMessage:
        "I want to make sure you get an accurate answer on this. I'm routing your conversation to a human support specialist with your full history preserved.",
      businessInfo:
        "Acme Technologies builds cloud workflow automation and real-time analytics APIs for modern SaaS engineering teams. Support hours: 24/7 AI + human coverage Monday–Friday 6 AM–10 PM EST (24/7 for Enterprise SLA). Headquarters: San Francisco, CA.",
      updatedAt: hoursAgo(4),
    },
    {
      id: "ai_aspriq",
      workspaceId: wsAspriq,
      name: "Nova AI",
      avatarColor: "#1E1F23",
      welcomeMessage:
        "Welcome to ASPRIQ Cloud support. How can I assist your infrastructure team today?",
      systemInstructions:
        "Respond concisely with technical accuracy. Escalate VPC peering and billing overrides to human engineers.",
      responseTone: "Formal",
      supportedLanguages: ["English"],
      enabled: true,
      handoverEnabled: true,
      confidenceThreshold: 0.6,
      handoverMessage:
        "Connecting you with an ASPRIQ Cloud Solutions Engineer right away.",
      businessInfo:
        "ASPRIQ Cloud delivers managed enterprise AI orchestration and multi-region SaaS infrastructure.",
      updatedAt: daysAgo(2),
    },
  ];

  const rawSources: Array<Omit<KnowledgeSource, "id" | "workspaceId" | "createdAt" | "updatedAt"> & { id: string; days: number }> = [
    {
      id: "ks_1",
      title: "Pricing Plans & Quotas",
      sourceType: "manual",
      category: "Billing & Plans",
      content:
        "Acme Technologies offers three plans: Starter ($49/month, 3 seats, 2,000 AI conversations/month), Pro ($149/month, 10 seats, 10,000 AI conversations/month, unlimited knowledge sources), and Enterprise (custom pricing, unlimited seats, 10,000 req/min API rate limit, 99.99% uptime SLA, dedicated TAM). Annual billing saves 20% across all paid tiers.",
      status: "indexed",
      days: 14,
    },
    {
      id: "ks_2",
      title: "Refund & Cancellation Policy",
      sourceType: "faq",
      category: "Billing & Plans",
      question: "What is Acme Technologies' refund policy?",
      answer:
        "We offer a full 14-day money-back guarantee on all new monthly and annual subscriptions. Duplicate charges are refunded immediately within 3–5 business days back to the original payment method. You can cancel anytime from Workspace Settings without cancellation fees.",
      content:
        "We offer a full 14-day money-back guarantee on all new monthly and annual subscriptions. Duplicate charges are refunded immediately within 3–5 business days back to the original payment method. You can cancel anytime from Workspace Settings without cancellation fees.",
      status: "indexed",
      days: 12,
    },
    {
      id: "ks_3",
      title: "SSO & Enterprise Authentication",
      sourceType: "document",
      fileName: "acme-saml-sso-guide.pdf",
      category: "Security",
      content:
        "SAML 2.0 Single Sign-On (Okta, Azure AD, Google Workspace, OneLogin) is included on the Enterprise plan. Admins can upload IdP XML metadata under Settings -> Security -> Single Sign-On. Certificate rotation supports dual-cert overlap for zero-downtime rollover.",
      status: "indexed",
      days: 10,
    },
    {
      id: "ks_4",
      title: "Security, SOC2 & GDPR Compliance",
      sourceType: "url",
      sourceUrl: "https://acmetech.io/trust",
      category: "Security",
      content:
        "Acme Technologies is SOC2 Type II certified, ISO 27001 aligned, and fully GDPR compliant. Customers can download audited SOC2 reports and execute our standard GDPR Data Processing Addendum (DPA) at trust.acmetech.io. All data is encrypted in transit via TLS 1.3 and at rest using AES-256.",
      status: "indexed",
      days: 9,
    },
    {
      id: "ks_5",
      title: "API & Webhook Architecture",
      sourceType: "document",
      fileName: "webhooks-v2-spec.txt",
      category: "Developers",
      content:
        "Webhooks deliver real-time JSON events over HTTPS. Failed deliveries retry with exponential backoff up to 5 times over 24 hours. Every request includes an X-Acme-Signature SHA-256 HMAC header computed over the raw request body. API rate limits are 300 req/min (Starter), 1,200 req/min (Pro), and 10,000 req/min (Enterprise).",
      status: "indexed",
      days: 7,
    },
    {
      id: "ks_6",
      title: "How to install the Chat Widget?",
      sourceType: "qa_pair",
      category: "Onboarding",
      question: "How do I install the Acme Technologies chat widget on my website?",
      answer:
        "Copy your workspace installation script from Website Chat Widget -> Installation Snippet and paste it before the closing </body> tag of your website. It works with Next.js, React, Shopify, Webflow, and plain HTML.",
      content:
        "Copy your workspace installation script from Website Chat Widget -> Installation Snippet and paste it before the closing </body> tag of your website. It works with Next.js, React, Shopify, Webflow, and plain HTML.",
      status: "indexed",
      days: 5,
    },
    {
      id: "ks_7",
      title: "Support Hours & SLA Commitments",
      sourceType: "manual",
      category: "Support Operations",
      content:
        "Our AI agent Aria responds 24/7 in under 5 seconds. Human support specialists are available Monday through Friday, 6:00 AM to 10:00 PM EST, with 24/7 emergency pager escalation for Enterprise SLA customers (15-minute urgent first response).",
      status: "indexed",
      days: 3,
    },
    {
      id: "ks_8",
      title: "Knowledge Base Upload Limits",
      sourceType: "qa_pair",
      category: "AI & Knowledge",
      question: "What file sizes and source limits apply to the Knowledge Base?",
      answer:
        "PDF and TXT uploads support up to 25 MB per document. Starter workspaces support 25 sources, while Pro and Enterprise workspaces include unlimited knowledge sources and automatic URL re-indexing.",
      content:
        "PDF and TXT uploads support up to 25 MB per document. Starter workspaces support 25 sources, while Pro and Enterprise workspaces include unlimited knowledge sources and automatic URL re-indexing.",
      status: "indexed",
      days: 2,
    },
  ];

  const knowledgeSources: KnowledgeSource[] = rawSources.map((s) => ({
    id: s.id,
    workspaceId: wsAcme,
    title: s.title,
    sourceType: s.sourceType,
    category: s.category,
    sourceUrl: s.sourceUrl,
    fileName: s.fileName,
    content: s.content,
    question: s.question,
    answer: s.answer,
    status: s.status,
    createdAt: daysAgo(s.days),
    updatedAt: daysAgo(Math.max(1, s.days - 1)),
  }));

  knowledgeSources.push({
    id: "ks_aspriq_1",
    workspaceId: wsAspriq,
    title: "ASPRIQ Cloud VPC Peering Guide",
    sourceType: "manual",
    category: "Infrastructure",
    content:
      "ASPRIQ Cloud supports AWS PrivateLink and GCP VPC Peering across us-east-1, eu-central-1, and ap-south-1.",
    status: "indexed",
    createdAt: daysAgo(12),
    updatedAt: daysAgo(5),
  });

  const knowledgeChunks: KnowledgeChunk[] = knowledgeSources.flatMap((src) =>
    chunkText(
      src.workspaceId,
      src.id,
      [src.title, src.question, src.answer, src.content].filter(Boolean).join("\n\n")
    )
  );

  const integrations: IntegrationItem[] = [
    {
      id: "int_widget",
      workspaceId: wsAcme,
      provider: "widget",
      name: "Website Widget",
      description:
        "Embed the customizable ConversiQ live chat & AI widget on your site with one script tag.",
      connected: true,
      isDemo: false,
      config: { domain: "acmetech.io", status: "Active on 4 pages" },
      updatedAt: daysAgo(5),
    },
    {
      id: "int_whatsapp",
      workspaceId: wsAcme,
      provider: "whatsapp",
      name: "WhatsApp Business API",
      description:
        "Receive and reply to verified WhatsApp customer threads directly inside your unified inbox.",
      connected: true,
      isDemo: true,
      config: { phoneNumber: "+1 (415) 555-0190", wabaId: "demo_waba_9921" },
      updatedAt: daysAgo(3),
    },
    {
      id: "int_slack",
      workspaceId: wsAcme,
      provider: "slack",
      name: "Slack",
      description:
        "Stream human handover alerts and VIP ticket notifications to #support-escalations.",
      connected: true,
      isDemo: true,
      config: { channel: "#support-escalations", workspace: "AcmeHQ" },
      updatedAt: daysAgo(2),
    },
    {
      id: "int_sheets",
      workspaceId: wsAcme,
      provider: "google_sheets",
      name: "Google Sheets",
      description:
        "Automatically log resolved conversation transcripts, CSAT ratings, and lead contacts.",
      connected: false,
      isDemo: true,
      config: { spreadsheetName: "Acme Support Metrics 2026" },
      updatedAt: daysAgo(10),
    },
    {
      id: "int_zapier",
      workspaceId: wsAcme,
      provider: "zapier",
      name: "Zapier",
      description:
        "Connect ConversiQ triggers to 6,000+ CRMs, billing tools, and ticketing workflows.",
      connected: false,
      isDemo: true,
      config: { triggerUrl: "https://hooks.zapier.com/demo/acme" },
      updatedAt: daysAgo(12),
    },
    {
      id: "int_webhooks",
      workspaceId: wsAcme,
      provider: "webhooks",
      name: "Custom API / Webhooks",
      description:
        "Subscribe to real-time conversation.created, message.received, and handover.triggered events.",
      connected: true,
      isDemo: true,
      config: {
        endpointUrl: "https://api.acmetech.io/webhooks/conversiq",
        signingSecret: "whsec_demo_acme_9f82a1c",
      },
      updatedAt: daysAgo(1),
    },
    // ASPRIQ Cloud integrations
    {
      id: "int_aspriq_widget",
      workspaceId: wsAspriq,
      provider: "widget",
      name: "Website Widget",
      description:
        "Embed the customizable ConversiQ live chat & AI widget on your site with one script tag.",
      connected: true,
      isDemo: false,
      config: { domain: "aspriq.io" },
      updatedAt: daysAgo(4),
    },
    {
      id: "int_aspriq_slack",
      workspaceId: wsAspriq,
      provider: "slack",
      name: "Slack",
      description:
        "Stream human handover alerts and VIP ticket notifications to Slack channels.",
      connected: false,
      isDemo: true,
      config: {},
      updatedAt: daysAgo(4),
    },
  ];

  const widgetConfigs: WidgetConfiguration[] = [
    {
      id: "wdg_acme",
      workspaceId: wsAcme,
      primaryColor: "#4F46E5",
      chatbotName: "Acme Support AI",
      welcomeMessage:
        "Hi there! Ask Aria AI anything about Acme Technologies, or ask to speak with an engineer.",
      greeting: "Typically replies in under 5 seconds",
      position: "bottom-right",
      isOnline: true,
      updatedAt: daysAgo(2),
    },
    {
      id: "wdg_aspriq",
      workspaceId: wsAspriq,
      primaryColor: "#1E1F23",
      chatbotName: "ASPRIQ Cloud Assistant",
      welcomeMessage: "Hello! How can ASPRIQ Cloud support your team today?",
      greeting: "24/7 Cloud Operations Desk",
      position: "bottom-right",
      isOnline: true,
      updatedAt: daysAgo(3),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "not_1",
      workspaceId: wsAcme,
      type: "human_handover",
      title: "Human handover requested",
      description:
        "Sophia Martinez (Northstar Labs) requested security review of Okta SAML XML.",
      conversationId: "conv_1",
      isRead: false,
      createdAt: minutesAgo(9),
    },
    {
      id: "not_2",
      workspaceId: wsAcme,
      type: "unassigned",
      title: "Urgent conversation unassigned",
      description:
        "Hannah Abbott (Verve Health) is awaiting legal countersignature on HIPAA BAA.",
      conversationId: "conv_9",
      isRead: false,
      createdAt: hoursAgo(4.8),
    },
    {
      id: "not_3",
      workspaceId: wsAcme,
      type: "new_conversation",
      title: "New VIP message on Slack",
      description:
        "Clara Lindqvist (NordicPay) asked for prorated pricing on 15 additional seats.",
      conversationId: "conv_5",
      isRead: true,
      createdAt: hoursAgo(1.5),
    },
  ];

  const conversationAssignments: ConversationAssignment[] = [
    {
      id: "asg_1",
      workspaceId: wsAcme,
      conversationId: "conv_2",
      assignedTo: "usr_dilan",
      assignedBy: "usr_dilan",
      reason: "Webhook log inspection",
      createdAt: minutesAgo(36),
    },
  ];

  return {
    users,
    workspaces,
    workspaceMembers,
    contacts,
    conversations,
    messages,
    aiAgents,
    knowledgeSources,
    knowledgeChunks,
    conversationAssignments,
    integrations,
    widgetConfigs,
    notifications,
    resetTokens: {},
  };
}
