import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  getSessionCookieConfig,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { getDb, persistDb, toSafeUser } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      workspaceName?: string;
    };

    const fullName = body.fullName?.trim() || "";
    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";
    const workspaceName = body.workspaceName?.trim() || "My Support Workspace";

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        {
          error:
            "Full name, valid email, and password (8+ characters) are required.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const userId = `usr_${crypto.randomUUID().slice(0, 8)}`;
    const wsId = `ws_${crypto.randomUUID().slice(0, 8)}`;
    const slugBase = workspaceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const newUser = {
      id: userId,
      email,
      passwordHash: hashPassword(password),
      fullName,
      jobTitle: "Workspace Owner",
      createdAt: now,
    };

    db.users.push(newUser);
    db.workspaces.push({
      id: wsId,
      name: workspaceName,
      slug: `${slugBase || "workspace"}-${wsId.slice(-4)}`,
      businessEmail: email,
      websiteUrl: "https://example.com",
      timezone: "UTC",
      isDemo: false,
      notificationPrefs: {
        newConversation: true,
        unassignedAlert: true,
        humanHandover: true,
        soundEnabled: true,
      },
      createdAt: now,
    });

    db.workspaceMembers.push({
      id: `mem_${crypto.randomUUID().slice(0, 8)}`,
      workspaceId: wsId,
      userId,
      fullName,
      email,
      jobTitle: "Workspace Owner",
      role: "Owner",
      status: "active",
      createdAt: now,
    });

    db.aiAgents.push({
      id: `ai_${wsId}`,
      workspaceId: wsId,
      name: "ConversiQ AI",
      avatarColor: "#4F46E5",
      welcomeMessage: `Hi! Welcome to ${workspaceName}. How can I help you today?`,
      systemInstructions:
        "Answer questions strictly from the configured Knowledge Base. Escalate uncertain requests to a human agent.",
      responseTone: "Professional",
      supportedLanguages: ["English"],
      enabled: true,
      handoverEnabled: true,
      confidenceThreshold: 0.55,
      handoverMessage:
        "I am routing your conversation to a human support specialist.",
      businessInfo: `${workspaceName} customer support workspace.`,
      updatedAt: now,
    });

    db.widgetConfigs.push({
      id: `wdg_${wsId}`,
      workspaceId: wsId,
      primaryColor: "#4F46E5",
      chatbotName: `${workspaceName} Support`,
      welcomeMessage: `Hi! How can ${workspaceName} help you today?`,
      greeting: "We typically reply in under a minute",
      position: "bottom-right",
      isOnline: true,
      updatedAt: now,
    });

    db.integrations.push(
      {
        id: `int_wdg_${wsId}`,
        workspaceId: wsId,
        provider: "widget",
        name: "Website Widget",
        description:
          "Embed the customizable ConversiQ live chat & AI widget on your site.",
        connected: true,
        isDemo: false,
        config: {},
        updatedAt: now,
      },
      {
        id: `int_slk_${wsId}`,
        workspaceId: wsId,
        provider: "slack",
        name: "Slack",
        description: "Send handover alerts and ticket updates to Slack.",
        connected: false,
        isDemo: true,
        config: {},
        updatedAt: now,
      }
    );

    persistDb(db);

    const token = signSessionToken({
      userId,
      activeWorkspaceId: wsId,
    });

    const res = NextResponse.json(
      { user: toSafeUser(newUser), activeWorkspaceId: wsId },
      { status: 201 }
    );
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 }
    );
  }
}
