import { requireMember } from "@/lib/auth";
import { generateCompanionReply } from "@/lib/ai";
import { rewriteSelfAddress } from "@/lib/companion";
import {
  listCompanionWindows,
  loadCompanionMessages,
  loadCompanionWindow,
  saveCompanionWindow,
  switchCompanionWindow,
} from "@/lib/companion-windows";
import {
  createCompanionFile,
  createCompanionTask,
  detectDeskAction,
  listCompanionTasks,
} from "@/lib/companion-desk";
import { aiProvider, ttsProvider } from "@/lib/integrations";
import { isLanguageId } from "@/lib/languages";
import { newId } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { error, json, rateLimit, readJson } from "@/lib/http";
import type { ChatMessage, Vibe } from "@/lib/types";
import { CHAT_LIMIT_MESSAGE } from "@/lib/daily-limits";
import { safetyReply } from "@/lib/safety";
import { spendDaily } from "@/lib/usage";
import { NextResponse } from "next/server";

const VIBES = new Set(["warm", "playful", "deep", "hype"]);

function publicSender(sender: string): ChatMessage["sender"] {
  return sender === "member" ? "member" : "soraya";
}

function mapMessages(rows: {
  id: string;
  sender: string;
  content: string;
  vibe: Vibe;
  created_at: string;
  card_kind?: string | null;
  card_ref?: string | null;
  card_title?: string | null;
}[]): ChatMessage[] {
  return rows.map((row) => ({
    id: row.id,
    sender: publicSender(row.sender),
    content: row.content,
    vibe: row.vibe,
    createdAt: String(row.created_at),
    card:
      (row.card_kind === "task" || row.card_kind === "file") && row.card_ref && row.card_title
        ? { kind: row.card_kind, id: row.card_ref, title: row.card_title }
        : undefined,
  }));
}

async function resolveWindow(userId: string, companionId?: string | null) {
  if (companionId) return switchCompanionWindow(userId, companionId);
  return loadCompanionWindow(userId);
}

export async function GET(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const url = new URL(request.url);
  const requestedId = url.searchParams.get("companionId");
  const companions = await listCompanionWindows(user.id);
  const companion = requestedId
    ? await loadCompanionWindow(user.id, requestedId)
    : companions.find((item) => item.active) ?? companions[0];
  if (!companion) return error("Open a companion window first", 404);
  const rows = await loadCompanionMessages(user.id, companion.id);
  const messages = mapMessages(rows).map((message) => {
    if (message.sender !== "soraya") return message;
    return { ...message, content: rewriteSelfAddress(message.content, user.name, companion.name) };
  });
  await Promise.all(
    messages.map((message, index) => {
      const original = rows[index]?.content;
      if (!original || original === message.content || message.sender !== "soraya") return Promise.resolve();
      return sql("update chat_messages set content = $1 where id = $2 and user_id = $3", [message.content, message.id, user.id]);
    }),
  );
  return json({
    messages,
    vibe: companion.vibe,
    language: companion.language,
    canChooseVibe: user.tier === "inner" || user.role === "founder",
    sharesWithCompanionModel: Boolean(await aiProvider()),
    neuralVoice: Boolean(await ttsProvider()),
    companion,
    companions,
    activeCompanionId: companions.find((item) => item.active)?.id ?? companion.id,
  });
}

export async function PATCH(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const companion = await resolveWindow(user.id, typeof body.companionId === "string" ? body.companionId : null);
  let vibe = companion.vibe;
  if (typeof body.vibe === "string" && VIBES.has(body.vibe)) {
    vibe = body.vibe as Vibe;
    if (user.tier !== "inner" && user.role !== "founder") vibe = "warm";
  }
  const language = typeof body.language === "string" && isLanguageId(body.language) ? body.language : companion.language;
  const saved = await saveCompanionWindow(user.id, companion.id, { ...companion, vibe, language });
  return json({ vibe: saved.vibe, language: saved.language, companionId: saved.id });
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  const companion = await resolveWindow(user.id, typeof body?.companionId === "string" ? body.companionId : null);
  if (!rateLimit(`chat:${user.id}`, 30, 60_000)) return error(`Give ${companion.name} a breath`, 429);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!content || content.length > 2000) return error("Write a shorter message");
  // Crisis and "are you real?" answers are free and must always get through.
  if (!safetyReply({ message: content }) && !(await spendDaily(user, "chat"))) return error(CHAT_LIMIT_MESSAGE, 429);
  let vibe = companion.vibe;
  if (typeof body?.vibe === "string" && VIBES.has(body.vibe)) vibe = body.vibe as Vibe;
  if (user.tier !== "inner" && user.role !== "founder") vibe = "warm";
  const requestedLanguage = typeof body?.language === "string" && isLanguageId(body.language)
    ? body.language
    : companion.language;
  const saved = await saveCompanionWindow(user.id, companion.id, {
    ...companion,
    vibe,
    language: requestedLanguage,
  });

  const historyRows = await sql<{
    id: string;
    sender: string;
    content: string;
    vibe: Vibe;
    created_at: string;
    card_kind: string | null;
    card_ref: string | null;
    card_title: string | null;
  }>(
    `select id, sender, content, vibe, created_at, card_kind, card_ref, card_title from chat_messages
     where user_id = $1 and companion_id = $2 order by created_at desc limit 24`,
    [user.id, saved.id],
  );
  const history = mapMessages(historyRows.reverse());
  const deskAction = detectDeskAction(content);
  let card: ChatMessage["card"];
  if (deskAction?.kind === "task") {
    const task = await createCompanionTask(user.id, saved.id, deskAction.title);
    card = { kind: "task", id: task.id, title: task.title };
  } else if (deskAction?.kind === "file") {
    const file = await createCompanionFile(user.id, saved.id, {
      name: deskAction.name,
      content: deskAction.content,
    });
    card = { kind: "file", id: file.id, title: file.name };
  }
  const tasks = await listCompanionTasks(user.id, saved.id);
  const reply = await generateCompanionReply({
    memberKey: user.id,
    name: user.name,
    tier: user.tier,
    vibe: saved.vibe,
    message: content,
    history,
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      category: "life" as const,
      isPriority: false,
      completed: task.completed,
    })),
    companion: saved,
    language: saved.language,
    deskNote: card
      ? card.kind === "task"
        ? `You just saved a task for this member titled "${card.title}". Acknowledge it briefly in your own voice.`
        : `You just saved a file for this member named "${card.title}". Acknowledge it briefly in your own voice.`
      : undefined,
  });

  const memberId = newId();
  const sorayaId = newId();
  const cardId = card ? newId() : null;
  const cardText = card
    ? card.kind === "task"
      ? `Task created: ${card.title}`
      : `File saved: ${card.title}`
    : "";
  await sql(
    `insert into chat_messages (id, user_id, companion_id, sender, content, vibe) values ($1,$2,$3,'member',$4,$5)`,
    [memberId, user.id, saved.id, content, vibe],
  );
  await sql(
    `insert into chat_messages (id, user_id, companion_id, sender, content, vibe) values ($1,$2,$3,'soraya',$4,$5)`,
    [sorayaId, user.id, saved.id, reply.text.slice(0, 4000), vibe],
  );
  if (card && cardId) {
    await sql(
      `insert into chat_messages (id, user_id, companion_id, sender, content, vibe, card_kind, card_ref, card_title)
       values ($1,$2,$3,'soraya',$4,$5,$6,$7,$8)`,
      [cardId, user.id, saved.id, cardText, vibe, card.kind, card.id, card.title],
    );
  }
  return json({
    member: { id: memberId, sender: "member", content, vibe },
    soraya: { id: sorayaId, sender: "soraya", content: reply.text, vibe },
    card: card && cardId ? { id: cardId, sender: "soraya", content: cardText, vibe, card } : null,
    language: saved.language,
    companionId: saved.id,
    companion: saved,
  });
}
