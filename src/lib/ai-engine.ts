import { GoogleGenAI } from "@google/genai";
import type {
  AIAgentConfig,
  KnowledgeChunk,
  KnowledgeSource,
  Message,
} from "@/types/conversiq";
import { resolveAICredentials } from "./ai-secrets";
import { extractKeywords } from "./seed-data";

export interface AIReplyResult {
  reply: string;
  confidence: number;
  sourcesUsed: string[];
  shouldHandover: boolean;
  mode: "gemini" | "groq" | "openai" | "demo-rag";
}

const HUMAN_REQUEST_PATTERNS = [
  /\bhuman\b/i,
  /\bagent\b/i,
  /\brepresentative\b/i,
  /\breal person\b/i,
  /\bspeak to someone\b/i,
  /\btalk to (a |an )?(person|engineer|manager|support|someone)\b/i,
  /\bescalate\b/i,
  /\blegal\b/i,
  /\bbaa\b/i,
  /\bcustom contract\b/i,
];

function scoreChunks(
  query: string,
  chunks: KnowledgeChunk[],
  sources: KnowledgeSource[]
): Array<{ chunk: KnowledgeChunk; sourceTitle: string; score: number }> {
  const qTokens = extractKeywords(query);
  const qLower = query.toLowerCase();
  const sourceMap = new Map(sources.map((s) => [s.id, s]));

  const scored = chunks.map((chunk) => {
    const src = sourceMap.get(chunk.sourceId);
    if (!src || src.status !== "indexed") {
      return { chunk, sourceTitle: src?.title ?? "Knowledge", score: 0 };
    }

    const contentLower = chunk.content.toLowerCase();
    const titleLower = src.title.toLowerCase();
    let hits = 0;

    for (const token of qTokens) {
      if (titleLower.includes(token)) hits += 2.2;
      if (chunk.keywords.includes(token)) hits += 1.5;
      else if (contentLower.includes(token)) hits += 1.0;
    }

    if (qLower.length > 4 && contentLower.includes(qLower)) {
      hits += 3;
    }

    const denominator = Math.max(2, qTokens.length * 1.4);
    const normalized = Math.min(0.98, hits / denominator);

    return {
      chunk,
      sourceTitle: src.title,
      score: Number(normalized.toFixed(2)),
    };
  });

  return scored
    .filter((item) => item.score > 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function applyTonePrefix(tone: AIAgentConfig["responseTone"], body: string) {
  switch (tone) {
    case "Friendly":
      return `Happy to help! ${body}`;
    case "Formal":
      return `Thank you for contacting support. ${body}`;
    case "Conversational":
      return `Here's what I found for you — ${body.charAt(0).toLowerCase()}${body.slice(1)}`;
    case "Professional":
    default:
      return body;
  }
}

function buildSystemPrompt(agent: AIAgentConfig, kbContext: string): string {
  return [
    `You are ${agent.name}, the AI customer support assistant.`,
    `Tone: ${agent.responseTone}. Supported languages: ${agent.supportedLanguages.join(", ")}.`,
    `System instructions: ${agent.systemInstructions}`,
    `Business information: ${agent.businessInfo}`,
    `STRICT GROUNDING RULE: Answer ONLY using the Knowledge Base Context and Business Information below. Never invent policies, prices, or SLAs. If the context does not answer the question, respond with the exact token [ESCALATE_HUMAN] followed by a polite explanation.`,
    `\nKnowledge Base Context:\n${kbContext}`,
  ].join("\n\n");
}

function formatResult(
  rawText: string,
  agent: AIAgentConfig,
  topConfidence: number,
  sourcesUsed: string[],
  mode: "gemini" | "groq" | "openai"
): AIReplyResult {
  const escalated = rawText.includes("[ESCALATE_HUMAN]");
  const cleanedText = rawText.replace(/\[ESCALATE_HUMAN\]/g, "").trim();
  return {
    reply: escalated
      ? agent.handoverMessage
      : cleanedText || agent.handoverMessage,
    confidence: escalated ? 0.3 : Math.max(0.76, topConfidence),
    sourcesUsed,
    shouldHandover: escalated && agent.handoverEnabled,
    mode,
  };
}

export async function generateAIReply(params: {
  query: string;
  history: Message[];
  agent: AIAgentConfig;
  sources: KnowledgeSource[];
  chunks: KnowledgeChunk[];
}): Promise<AIReplyResult> {
  const { query, history, agent, sources, chunks } = params;
  const creds = resolveAICredentials(agent.workspaceId);

  const userAskedForHuman = HUMAN_REQUEST_PATTERNS.some((re) => re.test(query));
  if (userAskedForHuman && agent.handoverEnabled) {
    return {
      reply: agent.handoverMessage,
      confidence: 0.25,
      sourcesUsed: [],
      shouldHandover: true,
      mode: creds.provider,
    };
  }

  const topMatches = scoreChunks(query, chunks, sources);
  const topConfidence = topMatches[0]?.score ?? 0;
  const sourcesUsed = Array.from(new Set(topMatches.map((m) => m.sourceTitle)));

  const kbContext =
    topMatches.length > 0
      ? topMatches
          .map((m, i) => `[Source ${i + 1}: ${m.sourceTitle}]\n${m.chunk.content}`)
          .join("\n\n")
      : "No matching Knowledge Base excerpts found.";

  const recentHistory = history.slice(-6).map((m) => ({
    role:
      m.senderType === "customer"
        ? ("user" as const)
        : ("assistant" as const),
    content: m.body,
  }));

  const systemPrompt = buildSystemPrompt(agent, kbContext);

  // 1. Google Gemini Free-Tier / Production Provider (@google/genai Interactions API)
  if (creds.provider === "gemini" && creds.apiKey) {
    try {
      const client = new GoogleGenAI({ apiKey: creds.apiKey });
      const historyBlock =
        recentHistory.length > 0
          ? recentHistory
              .map((h) => `${h.role === "user" ? "Customer" : agent.name}: ${h.content}`)
              .join("\n")
          : "";
      const inputPrompt = historyBlock
        ? `Conversation history:\n${historyBlock}\n\nLatest customer message:\n${query}`
        : query;

      const modelsToTry = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"];
      for (const model of modelsToTry) {
        try {
          const interaction = await Promise.race([
            client.interactions.create({
              model,
              system_instruction: systemPrompt,
              input: inputPrompt,
              store: false,
              generation_config: {
                temperature: 0.2,
                max_output_tokens: 450,
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("Gemini request timeout")), 8000)
            ),
          ]);
          const rawText = interaction.output_text?.trim();
          if (rawText) {
            return formatResult(
              rawText,
              agent,
              topConfidence,
              sourcesUsed,
              "gemini"
            );
          }
        } catch {
          // Try next Gemini model on transient error or timeout
        }
      }
    } catch {
      // Fall back gracefully to Demo RAG below
    }
  }

  // 2. Groq Free-Tier Provider (OpenAI-compatible endpoint)
  if (creds.provider === "groq" && creds.apiKey) {
    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${creds.apiKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            temperature: 0.2,
            messages: [
              { role: "system", content: systemPrompt },
              ...recentHistory,
              { role: "user", content: query },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() ?? "";
        if (rawText) {
          return formatResult(
            rawText,
            agent,
            topConfidence,
            sourcesUsed,
            "groq"
          );
        }
      }
    } catch {
      // Fall back gracefully to Demo RAG below
    }
  }

  // 3. OpenAI Provider
  if (creds.provider === "openai" && creds.apiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${creds.apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            ...recentHistory,
            { role: "user", content: query },
          ],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() ?? "";
        if (rawText) {
          return formatResult(
            rawText,
            agent,
            topConfidence,
            sourcesUsed,
            "openai"
          );
        }
      }
    } catch {
      // Fall back gracefully to Demo RAG below
    }
  }

  // 4. Clearly-labelled Demo Mode (KB-Grounded Retrieval) when no AI key is configured
  const trimmed = query.trim().toLowerCase();
  if (
    /^(hi|hello|hey|good morning|good afternoon)\b/.test(trimmed) &&
    trimmed.length < 24
  ) {
    return {
      reply: agent.welcomeMessage,
      confidence: 0.95,
      sourcesUsed: ["Agent Welcome Config"],
      shouldHandover: false,
      mode: "demo-rag",
    };
  }

  if (
    topMatches.length === 0 ||
    topConfidence < Math.min(0.45, agent.confidenceThreshold * 0.7)
  ) {
    if (agent.handoverEnabled) {
      return {
        reply: `${agent.handoverMessage} (No matching policy was found in the current Knowledge Base, so I will not guess.)`,
        confidence: topConfidence,
        sourcesUsed: [],
        shouldHandover: true,
        mode: "demo-rag",
      };
    }
    return {
      reply:
        "I couldn't find verified details about that in our Knowledge Base. Please share a bit more context or contact our support team directly.",
      confidence: topConfidence,
      sourcesUsed: [],
      shouldHandover: false,
      mode: "demo-rag",
    };
  }

  const combinedAnswer = topMatches
    .slice(0, 2)
    .map((m) => m.chunk.content)
    .join(" ");

  return {
    reply: applyTonePrefix(agent.responseTone, combinedAnswer),
    confidence: Math.max(0.68, topConfidence),
    sourcesUsed,
    shouldHandover: false,
    mode: "demo-rag",
  };
}
