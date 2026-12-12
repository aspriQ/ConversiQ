import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import {
  clearWorkspaceAISecret,
  setWorkspaceAISecret,
  type AIProviderType,
} from "@/lib/ai-secrets";
import { requireWorkspaceSession } from "@/lib/api-guard";
import { getWorkspaceSnapshot } from "@/lib/store";

export async function POST(req: Request) {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  const body = (await req.json()) as {
    provider?: AIProviderType;
    apiKey?: string;
  };

  const provider = body.provider || "gemini";
  const apiKey = body.apiKey?.trim() || "";

  if (!apiKey || apiKey.length < 10) {
    return NextResponse.json(
      { error: "Please enter a valid API key." },
      { status: 400 }
    );
  }

  // Verify the key against the selected provider before saving
  try {
    if (provider === "gemini") {
      const client = new GoogleGenAI({ apiKey });
      await client.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: "Reply with OK.",
        store: false,
        generation_config: { max_output_tokens: 8 },
      });
    } else if (provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: "Groq rejected this API key. Please check and retry." },
          { status: 400 }
        );
      }
    } else if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: "OpenAI rejected this API key. Please check and retry." },
          { status: 400 }
        );
      }
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Could not verify API key.";
    return NextResponse.json(
      { error: `Provider verification failed: ${msg}` },
      { status: 400 }
    );
  }

  setWorkspaceAISecret(guard.workspaceId, provider, apiKey);
  return NextResponse.json(
    getWorkspaceSnapshot(guard.user.id, guard.workspaceId)
  );
}

export async function DELETE() {
  const guard = await requireWorkspaceSession();
  if ("error" in guard) return guard.error;

  clearWorkspaceAISecret(guard.workspaceId);
  return NextResponse.json(
    getWorkspaceSnapshot(guard.user.id, guard.workspaceId)
  );
}
