import { runtimeKeys } from "./integrations";
import { builtinCompanionReply, rewriteSelfAddress, sorayaSystemPrompt } from "./companion";
import { nationalityById, shadeById, shapeById, toneById, type CompanionProfile } from "./companion-catalog";
import { safetyReply } from "./safety";
import { languagePromptRule, type LanguageId } from "./languages";
import type { ChatMessage, Task, Vibe } from "./types";

type PlanResult = {
  summary: string;
  morning: string[];
  afternoon: string[];
  evening: string[];
  priorities: string[];
};

async function chatCompletions(
  url: string,
  key: string,
  model: string,
  messages: { role: string; content: string }[],
  options?: { temperature?: number; max_tokens?: number },
) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.8,
      max_tokens: options?.max_tokens ?? 500,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`AI request failed (${response.status})`);
  }
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Empty AI response");
  return text;
}

type Provider = "xai" | "anthropic" | "openai";

/** Model per provider. Override with AI_MODEL_XAI / AI_MODEL_OPENAI / AI_MODEL_ANTHROPIC. */
function modelFor(provider: Provider): string {
  if (provider === "xai") return process.env.AI_MODEL_XAI?.trim() || "grok-3";
  if (provider === "openai") return process.env.AI_MODEL_OPENAI?.trim() || "gpt-4o-mini";
  return process.env.AI_MODEL_ANTHROPIC?.trim() || "claude-opus-5-6";
}

function endpointFor(provider: "xai" | "openai"): string {
  return provider === "xai" ? "https://api.x.ai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions";
}

/** Every provider with a key, in preference order, so one outage falls over to the next. */
async function configuredProviders(): Promise<{ provider: Provider; key: string }[]> {
  const keys = await runtimeKeys();
  const order: Provider[] = ["xai", "anthropic", "openai"];
  const preferred = process.env.AI_PROVIDER?.trim() as Provider | undefined;
  if (preferred && order.includes(preferred)) order.sort((a, b) => (a === preferred ? -1 : b === preferred ? 1 : 0));
  return order.flatMap((provider) => {
    const key = keys[provider];
    return key ? [{ provider, key }] : [];
  });
}

function logProviderFailure(provider: Provider, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  console.warn(`[ai] ${provider} (${modelFor(provider)}) failed: ${message.slice(0, 160)}`);
}

/** Shown when a live model is configured but every provider failed. Never a canned "companion" line. */
export function unavailableLine(companionName?: string): string {
  return `${companionName || "Soraya"} lost the connection for a moment. Send that again and she'll pick it right up.`;
}

function anthropicBody(system: string, messages: { role: string; content: string }[], stream: boolean) {
  // Current Claude models think adaptively and reject sampling params, so no temperature here.
  // max_tokens leaves room for thinking; effort "low" keeps chat replies quick.
  return JSON.stringify({
    model: modelFor("anthropic"),
    max_tokens: 4000,
    output_config: { effort: "low" },
    fallbacks: "default",
    ...(stream ? { stream: true } : {}),
    system,
    messages: messages.map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    })),
  });
}

function anthropicHeaders(key: string) {
  return {
    "x-api-key": key,
    "anthropic-version": "2023-06-01",
    "anthropic-beta": "server-side-fallback-2026-07-01",
    "content-type": "application/json",
  };
}

async function anthropicChat(
  key: string,
  system: string,
  messages: { role: string; content: string }[],
) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: anthropicHeaders(key),
    body: anthropicBody(system, messages, false),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`AI request failed (${response.status})`);
  const data = (await response.json()) as { stop_reason?: string; content?: { type?: string; text?: string }[] };
  if (data.stop_reason === "refusal") throw new Error("Model declined");
  const text = data.content?.filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim();
  if (!text) throw new Error("Empty AI response");
  return text;
}

type CompanionInput = {
  memberKey: string;
  name: string;
  tier: string;
  vibe: Vibe;
  message: string;
  history: ChatMessage[];
  tasks: Task[];
  companion?: CompanionProfile & { nickname?: string; standingNotes?: string };
  language?: LanguageId;
  deskNote?: string;
};

export type ReplySource = "live" | "builtin" | "unavailable";

function builtinText(input: CompanionInput): string {
  const language = input.language ?? "auto";
  const reply = rewriteSelfAddress(
    builtinCompanionReply({
      memberKey: input.memberKey,
      name: input.companion?.nickname?.trim() || input.name,
      message: input.message,
      vibe: input.vibe,
      tasks: input.tasks,
      historyCount: input.history.length,
      language,
      companionName: input.companion?.name,
      history: input.history,
    }),
    input.name,
    input.companion?.name,
  );
  const saved = input.deskNote?.includes("task")
    ? "I saved that task for you."
    : input.deskNote?.includes("file")
      ? "I saved that file for you."
      : "";
  return saved ? `${saved} ${reply}` : reply;
}

function companionPrompt(input: CompanionInput) {
  const nationality = input.companion ? nationalityById(input.companion.nationality) : undefined;
  const system = sorayaSystemPrompt({
    name: input.name,
    vibe: input.vibe,
    tasks: input.tasks,
    tier: input.tier,
    companion: input.companion
      ? {
          name: input.companion.name,
          nationalityLabel: nationality?.label ?? input.companion.nationality,
          flair: nationality?.flair ?? "Warm, specific, and respectful.",
          shapeLabel: shapeById(input.companion.shape)?.label ?? input.companion.shape,
          shadeLabel: shadeById(input.companion.shade)?.label ?? input.companion.shade,
          toneLabel: toneById(input.companion.tone)?.label ?? input.companion.tone,
          nickname: input.companion.nickname,
          standingNotes: input.companion.standingNotes,
        }
      : undefined,
    languageRule: languagePromptRule(input.language ?? "auto"),
    deskNote: input.deskNote,
  });
  const history = input.history.slice(-16).map((m) => ({
    role: m.sender === "soraya" ? "assistant" : "user",
    content: m.content.slice(0, 2000),
  }));
  return { system, messages: [...history, { role: "user", content: input.message }] };
}

/**
 * Companion reply. With no AI key it uses the built-in conversation engine ("builtin").
 * With a key it only ever returns real model text ("live"); if every configured provider
 * fails it says so plainly ("unavailable") instead of pretending with a canned line.
 */
export async function generateCompanionReply(
  input: CompanionInput,
): Promise<{ text: string; source: ReplySource }> {
  // Crisis and "are you real?" messages always get fixed safety text, never a model reply.
  const safe = safetyReply({ message: input.message, companionName: input.companion?.name, language: input.language });
  if (safe) return { text: safe, source: "builtin" };
  const providers = await configuredProviders();
  if (!providers.length) return { text: builtinText(input), source: "builtin" };
  const clean = (text: string) => rewriteSelfAddress(text, input.name, input.companion?.name);
  const { system, messages } = companionPrompt(input);
  const live = { temperature: 0.88, max_tokens: 280 };
  for (const { provider, key } of providers) {
    try {
      const text =
        provider === "anthropic"
          ? await anthropicChat(key, system, messages)
          : await chatCompletions(endpointFor(provider), key, modelFor(provider), [{ role: "system", content: system }, ...messages], live);
      return { text: clean(text), source: "live" };
    } catch (err) {
      logProviderFailure(provider, err);
    }
  }
  return { text: unavailableLine(input.companion?.name), source: "unavailable" };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function* streamOpenAiCompatible(
  url: string,
  key: string,
  model: string,
  messages: { role: string; content: string }[],
): AsyncGenerator<string> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.88,
      max_tokens: 280,
      stream: true,
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok || !response.body) throw new Error(`AI request failed (${response.status})`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      const parsed = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
      const token = parsed.choices?.[0]?.delta?.content;
      if (token) yield token;
    }
  }
}

async function* streamAnthropic(
  key: string,
  system: string,
  messages: { role: string; content: string }[],
): AsyncGenerator<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: anthropicHeaders(key),
    body: anthropicBody(system, messages, true),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok || !response.body) throw new Error(`AI request failed (${response.status})`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload) continue;
      const parsed = JSON.parse(payload) as {
        type?: string;
        delta?: { type?: string; text?: string; stop_reason?: string };
        error?: { message?: string };
      };
      if (parsed.type === "content_block_delta" && parsed.delta?.type === "text_delta" && parsed.delta.text) {
        yield parsed.delta.text;
      }
      if (parsed.type === "message_delta" && parsed.delta?.stop_reason === "refusal") throw new Error("Model declined");
      if (parsed.type === "error") throw new Error(parsed.error?.message || "Stream error");
    }
  }
}

async function* streamWords(text: string): AsyncGenerator<string> {
  const parts = text.split(/(\s+)/).filter(Boolean);
  for (const part of parts) {
    yield part;
    await delay(part.trim() ? 28 : 8);
  }
}

export async function* streamCompanionReply(
  input: CompanionInput,
): AsyncGenerator<string, { text: string; source: ReplySource }> {
  const safe = safetyReply({ message: input.message, companionName: input.companion?.name, language: input.language });
  if (safe) {
    yield safe;
    return { text: safe, source: "builtin" };
  }
  const providers = await configuredProviders();
  if (!providers.length) {
    const text = builtinText(input);
    yield* streamWords(text);
    return { text, source: "builtin" };
  }
  const clean = (text: string) => rewriteSelfAddress(text, input.name, input.companion?.name);
  const { system, messages } = companionPrompt(input);
  for (const { provider, key } of providers) {
    let raw = "";
    try {
      const sourceStream =
        provider === "anthropic"
          ? streamAnthropic(key, system, messages)
          : streamOpenAiCompatible(endpointFor(provider), key, modelFor(provider), [
              { role: "system", content: system },
              ...messages,
            ]);
      for await (const token of sourceStream) {
        raw += token;
        yield token;
      }
      const text = clean(raw.trim());
      if (!text) throw new Error("Empty AI response");
      return { text, source: "live" };
    } catch (err) {
      logProviderFailure(provider, err);
      // Part of a real reply already reached the member: keep it rather than splice in other text.
      if (raw.trim()) return { text: clean(raw.trim()), source: "live" };
    }
  }
  const text = unavailableLine(input.companion?.name);
  yield* streamWords(text);
  return { text, source: "unavailable" };
}

function fallbackPlan(brainDump: string, tasks: Task[]): PlanResult {
  const fromDump = brainDump
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1)
    .slice(0, 8);
  const fromTasks = tasks.filter((t) => !t.completed).map((t) => t.title);
  const items = [...new Set([...fromDump, ...fromTasks])].slice(0, 8);
  const priorities = items.slice(0, 3);
  return {
    summary: items.length
      ? "A calm shape for the day: one meaningful morning win, a focused afternoon, and a softer evening."
      : "Start light. Name three things that would make today feel kind and complete.",
    priorities: priorities.length ? priorities : ["Choose one kind priority", "Move your body", "Close the day gently"],
    morning: items.slice(0, 2).length ? items.slice(0, 2) : ["Set the tone with one clear start"],
    afternoon: items.slice(2, 5).length ? items.slice(2, 5) : ["Protect a focus block"],
    evening: items.slice(5, 8).length ? items.slice(5, 8) : ["Wind down and check in"],
  };
}

export async function generateDayPlan(input: {
  name: string;
  brainDump: string;
  tasks: Task[];
}): Promise<PlanResult & { source: "live" | "builtin" }> {
  const providers = await configuredProviders();
  const built = fallbackPlan(input.brainDump, input.tasks);
  if (!providers.length) return { ...built, source: "builtin" };

  const prompt = `You are Soraya, planning a calm day for ${input.name}.
Brain dump: ${input.brainDump || "(none)"}
Open tasks: ${input.tasks.filter((t) => !t.completed).map((t) => t.title).join("; ") || "(none)"}
Return ONLY JSON with keys summary (string), priorities (array of 3 strings), morning (string array), afternoon (string array), evening (string array).`;

  for (const { provider, key } of providers) {
    try {
      const raw =
        provider === "anthropic"
          ? await anthropicChat(key, "Return JSON only.", [{ role: "user", content: prompt }])
          : await chatCompletions(endpointFor(provider), key, modelFor(provider), [{ role: "user", content: prompt }]);
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) continue;
      const parsed = JSON.parse(match[0]) as Partial<PlanResult>;
      return {
        summary: typeof parsed.summary === "string" ? parsed.summary : built.summary,
        priorities: Array.isArray(parsed.priorities) ? parsed.priorities.map(String).slice(0, 3) : built.priorities,
        morning: Array.isArray(parsed.morning) ? parsed.morning.map(String).slice(0, 4) : built.morning,
        afternoon: Array.isArray(parsed.afternoon) ? parsed.afternoon.map(String).slice(0, 4) : built.afternoon,
        evening: Array.isArray(parsed.evening) ? parsed.evening.map(String).slice(0, 4) : built.evening,
        source: "live",
      };
    } catch (err) {
      logProviderFailure(provider, err);
    }
  }
  return { ...built, source: "builtin" };
}
