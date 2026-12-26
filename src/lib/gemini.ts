import { resolveSecret } from "./founder-secrets";

// The founder's own key goes straight to Google. Without one, Netlify's AI Gateway supplies
// a key and bills the project's credits, when Netlify injects it.
export const GOOGLE_BASE = "https://generativelanguage.googleapis.com";
const MODEL = "gemini-3.8-flash";
// Thinking counts toward this limit, so it is higher than the short replies need.
const MAX_OUTPUT_TOKENS = 1024;

type ChatTurn = { role: string; content: string };
type GeminiChunk = { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };

type Connection = { key: string; base: string; via: "own key" | "Netlify" };

function gatewayFrom(keyName: string, urlName: string): Connection | null {
  const key = process.env[keyName]?.trim();
  const base = process.env[urlName]?.trim().replace(/\/+$/, "");
  return key && base ? { key, base, via: "Netlify" } : null;
}

export async function geminiConnection(): Promise<Connection | null> {
  const own = await resolveSecret("GEMINI_API_KEY");
  if (own) return { key: own, base: GOOGLE_BASE, via: "own key" };
  return (
    gatewayFrom("GEMINI_API_KEY", "GOOGLE_GEMINI_BASE_URL") ??
    gatewayFrom("NETLIFY_AI_GATEWAY_KEY", "NETLIFY_AI_GATEWAY_URL")
  );
}

function textOf(chunk: GeminiChunk): string {
  return (chunk.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}

async function request(action: string, system: string, turns: ChatTurn[], temperature: number) {
  const connection = await geminiConnection();
  if (!connection) throw new Error("Gemini is not connected");
  // Gemini expects the conversation to open with the member.
  const start = turns.findIndex((turn) => turn.role !== "assistant");
  const response = await fetch(`${connection.base}/v1beta/models/${MODEL}:${action}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": connection.key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.slice(Math.max(0, start)).map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content }],
      })),
      generationConfig: {
        temperature,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        thinkingConfig: { thinkingLevel: "low" },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    throw new Error(`Gemini request failed (${response.status}) ${detail}`);
  }
  return response;
}

export async function geminiChat(system: string, turns: ChatTurn[], temperature = 0.8): Promise<string> {
  const response = await request("generateContent", system, turns, temperature);
  const text = textOf((await response.json()) as GeminiChunk).trim();
  if (!text) throw new Error("Empty Gemini response");
  return text;
}

export async function* streamGemini(system: string, turns: ChatTurn[], temperature = 0.88): AsyncGenerator<string> {
  const response = await request("streamGenerateContent?alt=sse", system, turns, temperature);
  if (!response.body) throw new Error("Empty Gemini response");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += done ? "\n" : decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const text = textOf(JSON.parse(line.slice(5)) as GeminiChunk);
      if (text) yield text;
    }
    if (done) break;
  }
}
