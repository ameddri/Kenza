import { aiProvider, runtimeKeys } from "./integrations";
import { builtinCompanionReply, rewriteSelfAddress, sorayaSystemPrompt } from "./companion";
import { nationalityById, shadeById, shapeById, toneById, type CompanionProfile } from "./companion-catalog";
import { geminiChat, streamGemini } from "./gemini";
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

async function anthropicChat(
  key: string,
  system: string,
  messages: { role: string; content: string }[],
  options?: { temperature?: number; max_tokens?: number },
) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: options?.max_tokens ?? 500,
      temperature: options?.temperature ?? 0.8,
      system,
      messages: messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
    }),
  });
  if (!response.ok) throw new Error(`AI request failed (${response.status})`);
  const data = (await response.json()) as { content?: { text?: string }[] };
  const text = data.content?.map((c) => c.text ?? "").join("").trim();
  if (!text) throw new Error("Empty AI response");
  return text;
}

export async function generateCompanionReply(input: {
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
}): Promise<{ text: string; source: "live" | "builtin" }> {
  const safe = safetyReply({ message: input.message, companionName: input.companion?.name, language: input.language });
  if (safe) return { text: safe, source: "builtin" };
  const keys = await runtimeKeys();
  const provider = await aiProvider();
  const language = input.language ?? "auto";
  const clean = (text: string) => rewriteSelfAddress(text, input.name, input.companion?.name);
  const fallback = () => {
    const reply = clean(builtinCompanionReply({
      memberKey: input.memberKey,
      name: input.companion?.nickname?.trim() || input.name,
      message: input.message,
      vibe: input.vibe,
      tasks: input.tasks,
      historyCount: input.history.length,
      language,
      companionName: input.companion?.name,
      history: input.history,
    }));
    const saved = input.deskNote?.includes("task")
      ? "I saved that task for you."
      : input.deskNote?.includes("file")
        ? "I saved that file for you."
        : "";
    return {
      text: saved ? `${saved} ${reply}` : reply,
      source: "builtin" as const,
    };
  };
  if (!provider) return fallback();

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
    languageRule: languagePromptRule(language),
    deskNote: input.deskNote,
  });
  const history = input.history.slice(-16).map((m) => ({
    role: m.sender === "soraya" ? "assistant" : "user",
    content: m.content.slice(0, 2000),
  }));
  const messages = [...history, { role: "user", content: input.message }];
  const live = { temperature: 0.88, max_tokens: 280 };

  try {
    if (provider === "gemini") {
      return { text: clean(await geminiChat(system, messages, live.temperature)), source: "live" };
    }
    if (provider === "xai") {
      const text = await chatCompletions(
        "https://api.x.ai/v1/chat/completions",
        keys.xai!,
        "grok-3",
        [{ role: "system", content: system }, ...messages],
        live,
      );
      return { text: clean(text), source: "live" };
    }
    if (provider === "openai") {
      const text = await chatCompletions(
        "https://api.openai.com/v1/chat/completions",
        keys.openai!,
        "gpt-4o-mini",
        [{ role: "system", content: system }, ...messages],
        live,
      );
      return { text: clean(text), source: "live" };
    }
    const text = await anthropicChat(keys.anthropic!, system, messages, live);
    return { text: clean(text), source: "live" };
  } catch (error) {
    console.error("AI reply failed, using a built-in answer:", error instanceof Error ? error.message : error);
    return fallback();
  }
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
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 280,
      temperature: 0.88,
      stream: true,
      system,
      messages: messages.map((message) => ({
        role: message.role === "assistant" ? "assistant" : "user",
        content: message.content,
      })),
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
      if (!payload) continue;
      const parsed = JSON.parse(payload) as { type?: string; delta?: { text?: string } };
      if (parsed.type === "content_block_delta" && parsed.delta?.text) yield parsed.delta.text;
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

export async function* streamCompanionReply(input: {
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
}): AsyncGenerator<string, { text: string; source: "live" | "builtin" }> {
  const safe = safetyReply({ message: input.message, companionName: input.companion?.name, language: input.language });
  if (safe) {
    yield safe;
    return { text: safe, source: "builtin" };
  }
  const keys = await runtimeKeys();
  const provider = await aiProvider();
  const language = input.language ?? "auto";
  const clean = (text: string) => rewriteSelfAddress(text, input.name, input.companion?.name);
  const fallbackText = () => {
    const reply = clean(builtinCompanionReply({
      memberKey: input.memberKey,
      name: input.companion?.nickname?.trim() || input.name,
      message: input.message,
      vibe: input.vibe,
      tasks: input.tasks,
      historyCount: input.history.length,
      language,
      companionName: input.companion?.name,
      history: input.history,
    }));
    const saved = input.deskNote?.includes("task")
      ? "I saved that task for you."
      : input.deskNote?.includes("file")
        ? "I saved that file for you."
        : "";
    return saved ? `${saved} ${reply}` : reply;
  };

  if (!provider) {
    const text = fallbackText();
    yield* streamWords(text);
    return { text, source: "builtin" };
  }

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
    languageRule: languagePromptRule(language),
    deskNote: input.deskNote,
  });
  const history = input.history.slice(-16).map((message) => ({
    role: message.sender === "soraya" ? "assistant" : "user",
    content: message.content.slice(0, 2000),
  }));
  const messages = [...history, { role: "user", content: input.message }];

  try {
    let raw = "";
    const sourceStream = provider === "gemini"
      ? streamGemini(system, messages)
      : provider === "anthropic"
      ? streamAnthropic(keys.anthropic!, system, messages)
      : streamOpenAiCompatible(
          provider === "xai" ? "https://api.x.ai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions",
          provider === "xai" ? keys.xai! : keys.openai!,
          provider === "xai" ? "grok-3" : "gpt-4o-mini",
          [{ role: "system", content: system }, ...messages],
        );
    for await (const token of sourceStream) {
      raw += token;
      yield token;
    }
    const text = clean(raw.trim());
    if (!text) throw new Error("Empty AI response");
    return { text, source: "live" };
  } catch (error) {
    console.error("AI reply failed, using a built-in answer:", error instanceof Error ? error.message : error);
    const text = fallbackText();
    yield* streamWords(text);
    return { text, source: "builtin" };
  }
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
  const keys = await runtimeKeys();
  const provider = await aiProvider();
  const built = fallbackPlan(input.brainDump, input.tasks);
  if (!provider) return { ...built, source: "builtin" };

  const prompt = `You are Soraya, planning a calm day for ${input.name}.
Brain dump: ${input.brainDump || "(none)"}
Open tasks: ${input.tasks.filter((t) => !t.completed).map((t) => t.title).join("; ") || "(none)"}
Return ONLY JSON with keys summary (string), priorities (array of 3 strings), morning (string array), afternoon (string array), evening (string array).`;

  try {
    let raw = "";
    if (provider === "gemini") {
      raw = await geminiChat("Return JSON only.", [{ role: "user", content: prompt }]);
    } else if (provider === "anthropic") {
      raw = await anthropicChat(keys.anthropic!, "Return JSON only.", [
        { role: "user", content: prompt },
      ]);
    } else if (provider === "xai") {
      raw = await chatCompletions(
        "https://api.x.ai/v1/chat/completions",
        keys.xai!,
        "grok-3",
        [{ role: "user", content: prompt }],
      );
    } else {
      raw = await chatCompletions(
        "https://api.openai.com/v1/chat/completions",
        keys.openai!,
        "gpt-4o-mini",
        [{ role: "user", content: prompt }],
      );
    }
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { ...built, source: "builtin" };
    const parsed = JSON.parse(match[0]) as Partial<PlanResult>;
    return {
      summary: typeof parsed.summary === "string" ? parsed.summary : built.summary,
      priorities: Array.isArray(parsed.priorities) ? parsed.priorities.map(String).slice(0, 3) : built.priorities,
      morning: Array.isArray(parsed.morning) ? parsed.morning.map(String).slice(0, 4) : built.morning,
      afternoon: Array.isArray(parsed.afternoon) ? parsed.afternoon.map(String).slice(0, 4) : built.afternoon,
      evening: Array.isArray(parsed.evening) ? parsed.evening.map(String).slice(0, 4) : built.evening,
      source: "live",
    };
  } catch {
    return { ...built, source: "builtin" };
  }
}
