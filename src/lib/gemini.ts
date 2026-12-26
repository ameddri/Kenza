import { resolveSecret } from "./founder-secrets";

// The founder's own key goes straight to Google. Without one, Netlify's AI Gateway supplies
// a key and bills the project's credits, when Netlify injects it.
export const GOOGLE_BASE = "https://generativelanguage.googleapis.com";
// Tried in order. Google's free tier often answers 503 (busy) on its newest model.
const MODELS = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite"];
const ATTEMPT_MS = 5000;
const TOTAL_MS = 14000;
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

function netlifyConnection(): Connection | null {
  return (
    gatewayFrom("GEMINI_API_KEY", "GOOGLE_GEMINI_BASE_URL") ??
    gatewayFrom("NETLIFY_AI_GATEWAY_KEY", "NETLIFY_AI_GATEWAY_URL")
  );
}

export async function geminiConnection(): Promise<Connection | null> {
  const own = await resolveSecret("GEMINI_API_KEY");
  return own ? { key: own, base: GOOGLE_BASE, via: "own key" } : netlifyConnection();
}

function textOf(chunk: GeminiChunk): string {
  return (chunk.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}

async function attempt(connection: Connection, model: string, action: string, body: string, left: number) {
  const controller = new AbortController();
  // Short wait for an answer to begin; once it has, it may use the rest of the time.
  let timer = setTimeout(() => controller.abort(new Error("no answer in time")), Math.min(ATTEMPT_MS, left));
  try {
    const response = await fetch(`${connection.base}/v1beta/models/${model}:${action}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": connection.key },
      body,
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 200);
      throw Object.assign(new Error(`${model} ${response.status} ${detail}`), { status: response.status });
    }
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(new Error("answer took too long")), left);
    return response;
  } catch (error) {
    clearTimeout(timer);
    throw error;
  }
}

async function request(action: string, system: string, turns: ChatTurn[], temperature: number) {
  const first = await geminiConnection();
  if (!first) throw new Error("Gemini is not connected");
  // Gemini expects the conversation to open with the member.
  const start = turns.findIndex((turn) => turn.role !== "assistant");
  const body = JSON.stringify({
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
  });
  const backup = first.via === "own key" ? netlifyConnection() : null;
  // The free key first, then Netlify, which costs credits.
  const tries = MODELS.map((model) => ({ connection: first, model }));
  if (backup) tries.splice(2, 1, { connection: backup, model: MODELS[0] });
  const deadline = Date.now() + TOTAL_MS;
  const failures: string[] = [];
  let refusedKey = false;
  for (const { connection, model } of tries) {
    const left = deadline - Date.now();
    if (left < 500) break;
    if (refusedKey && connection === first) continue;
    try {
      const response = await attempt(connection, model, action, body, left);
      if (failures.length) console.warn(`Gemini backup used: ${connection.via} ${model} after ${failures.join(" | ")}`);
      return { response, via: connection.via };
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) refusedKey = true;
      failures.push(`${connection.via}: ${error instanceof Error ? error.message : "failed"}`);
    }
  }
  throw new Error(`Gemini request failed. ${failures.join(" | ")}`.slice(0, 600));
}

export async function geminiChat(system: string, turns: ChatTurn[], temperature = 0.8): Promise<string> {
  return (await geminiAnswer(system, turns, temperature)).text;
}

export async function geminiAnswer(system: string, turns: ChatTurn[], temperature = 0.8) {
  const { response, via } = await request("generateContent", system, turns, temperature);
  const text = textOf((await response.json()) as GeminiChunk).trim();
  if (!text) throw new Error("Empty Gemini response");
  return { text, via };
}

export async function* streamGemini(system: string, turns: ChatTurn[], temperature = 0.88): AsyncGenerator<string> {
  const { response } = await request("streamGenerateContent?alt=sse", system, turns, temperature);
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
