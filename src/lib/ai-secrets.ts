import fs from "node:fs";
import path from "node:path";

export type AIProviderType = "gemini" | "groq" | "openai";

interface StoredSecret {
  provider: AIProviderType;
  apiKey: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const SECRETS_PATH = path.join(DATA_DIR, "ai-secrets.json");

function readSecretsMap(): Record<string, StoredSecret> {
  try {
    if (fs.existsSync(SECRETS_PATH)) {
      return JSON.parse(fs.readFileSync(SECRETS_PATH, "utf8")) as Record<
        string,
        StoredSecret
      >;
    }
  } catch {
    // Ignore parse errors
  }
  return {};
}

function writeSecretsMap(map: Record<string, StoredSecret>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SECRETS_PATH, JSON.stringify(map, null, 2), "utf8");
  } catch {
    // Ignore write failure in read-only environments
  }
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function setWorkspaceAISecret(
  workspaceId: string,
  provider: AIProviderType,
  apiKey: string
): void {
  const map = readSecretsMap();
  map[workspaceId] = {
    provider,
    apiKey: apiKey.trim(),
    updatedAt: new Date().toISOString(),
  };
  writeSecretsMap(map);
}

export function clearWorkspaceAISecret(workspaceId: string): void {
  const map = readSecretsMap();
  delete map[workspaceId];
  writeSecretsMap(map);
}

export function resolveAICredentials(workspaceId?: string): {
  provider: AIProviderType | "demo-rag";
  apiKey: string | null;
  modelName: string;
  modeLabel: string;
  maskedKeyHint?: string;
} {
  // 1. Check workspace-saved server secret first (never exposed to browser)
  if (workspaceId) {
    const saved = readSecretsMap()[workspaceId];
    if (saved?.apiKey) {
      if (saved.provider === "gemini") {
        return {
          provider: "gemini",
          apiKey: saved.apiKey,
          modelName: "gemini-3.5-flash-lite",
          modeLabel: "Live Google Gemini AI + RAG",
          maskedKeyHint: maskApiKey(saved.apiKey),
        };
      }
      if (saved.provider === "groq") {
        return {
          provider: "groq",
          apiKey: saved.apiKey,
          modelName: "llama-3.3-70b-versatile",
          modeLabel: "Live Groq Free AI + RAG",
          maskedKeyHint: maskApiKey(saved.apiKey),
        };
      }
      if (saved.provider === "openai") {
        return {
          provider: "openai",
          apiKey: saved.apiKey,
          modelName: "gpt-4o-mini",
          modeLabel: "Live OpenAI + RAG",
          maskedKeyHint: maskApiKey(saved.apiKey),
        };
      }
    }
  }

  // 2. Check environment variables (free providers prioritized first)
  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim();
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      modelName: "gemini-3.5-flash-lite",
      modeLabel: "Live Google Gemini AI + RAG",
      maskedKeyHint: maskApiKey(geminiKey),
    };
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    return {
      provider: "groq",
      apiKey: groqKey,
      modelName: "llama-3.3-70b-versatile",
      modeLabel: "Live Groq Free AI + RAG",
      maskedKeyHint: maskApiKey(groqKey),
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      modelName: "gpt-4o-mini",
      modeLabel: "Live OpenAI + RAG",
      maskedKeyHint: maskApiKey(openaiKey),
    };
  }

  return {
    provider: "demo-rag",
    apiKey: null,
    modelName: "local-kb-rag",
    modeLabel: "Demo AI Mode (KB-Grounded Retrieval)",
  };
}
