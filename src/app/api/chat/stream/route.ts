import { requireMember } from "@/lib/auth";
import { streamCompanionReply } from "@/lib/ai";
import { loadCompanionWindow } from "@/lib/companion-windows";
import {
  createCompanionFile,
  createCompanionTask,
  detectDeskAction,
  listCompanionTasks,
} from "@/lib/companion-desk";
import { isLanguageId } from "@/lib/languages";
import { newId } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { error, rateLimit, readJson } from "@/lib/http";
import type { ChatMessage, Vibe } from "@/lib/types";
import { CHAT_LIMIT_MESSAGE } from "@/lib/daily-limits";
import { safetyReply } from "@/lib/safety";
import { spendDaily } from "@/lib/usage";
import { NextResponse } from "next/server";

const VIBES = new Set(["warm", "playful", "deep", "hype"]);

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
    sender: row.sender === "member" ? "member" : "soraya",
    content: row.content,
    vibe: row.vibe,
    createdAt: String(row.created_at),
    card:
      (row.card_kind === "task" || row.card_kind === "file") && row.card_ref && row.card_title
        ? { kind: row.card_kind, id: row.card_ref, title: row.card_title }
        : undefined,
  }));
}

function sse(event: string, data: unknown) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  let companion;
  try {
    companion = await loadCompanionWindow(
      user.id,
      typeof body?.companionId === "string" ? body.companionId : null,
    );
  } catch {
    return error("Open a companion window first", 404);
  }
  if (!rateLimit(`chat:${user.id}`, 30, 60_000)) return error(`Give ${companion.name} a breath`, 429);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!content || content.length > 2000) return error("Write a shorter message");
  // Crisis and "are you real?" answers are free and must always get through.
  if (!safetyReply({ message: content }) && !(await spendDaily(user, "chat"))) return error(CHAT_LIMIT_MESSAGE, 429);

  let vibe = companion.vibe;
  if (typeof body?.vibe === "string" && VIBES.has(body.vibe)) vibe = body.vibe as Vibe;
  if (user.tier !== "inner" && user.role !== "founder") vibe = "warm";
  const language = typeof body?.language === "string" && isLanguageId(body.language)
    ? body.language
    : companion.language;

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
    [user.id, companion.id],
  );
  const history = mapMessages(historyRows.reverse());
  const deskAction = detectDeskAction(content);
  let card: ChatMessage["card"];
  if (deskAction?.kind === "task") {
    const task = await createCompanionTask(user.id, companion.id, deskAction.title);
    card = { kind: "task", id: task.id, title: task.title };
  } else if (deskAction?.kind === "file") {
    const file = await createCompanionFile(user.id, companion.id, {
      name: deskAction.name,
      content: deskAction.content,
    });
    card = { kind: "file", id: file.id, title: file.name };
  }
  const tasks = await listCompanionTasks(user.id, companion.id);
  const deskNote = card
    ? card.kind === "task"
      ? `You just saved a task for this member titled "${card.title}". Acknowledge it briefly in your own voice.`
      : `You just saved a file for this member named "${card.title}". Acknowledge it briefly in your own voice.`
    : undefined;

  const memberId = newId();
  const sorayaId = newId();
  const cardId = card ? newId() : null;
  const cardText = card
    ? card.kind === "task"
      ? `Task created: ${card.title}`
      : `File saved: ${card.title}`
    : "";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sse(event, data)));
      };
      try {
        await sql(
          `insert into chat_messages (id, user_id, companion_id, sender, content, vibe) values ($1,$2,$3,'member',$4,$5)`,
          [memberId, user.id, companion.id, content, vibe],
        );
        send("ready", { ok: true });
        send("member", { id: memberId, sender: "member", content, vibe });

        const iterator = streamCompanionReply({
          memberKey: user.id,
          name: user.name,
          tier: user.tier,
          vibe,
          message: content,
          history,
          tasks: tasks.map((task) => ({
            id: task.id,
            title: task.title,
            category: "life" as const,
            isPriority: false,
            completed: task.completed,
          })),
          companion,
          language,
          deskNote,
        });

        let reply = "";
        while (true) {
          const next = await iterator.next();
          if (next.done) {
            reply = next.value?.text?.trim() || reply.trim();
            break;
          }
          if (next.value) {
            reply += next.value;
            send("token", { text: next.value });
          }
        }
        if (!reply.trim()) reply = "I'm here. Say that again and I'll stay with you.";

        await sql(
          `insert into chat_messages (id, user_id, companion_id, sender, content, vibe) values ($1,$2,$3,'soraya',$4,$5)`,
          [sorayaId, user.id, companion.id, reply.slice(0, 4000), vibe],
        );
        if (card && cardId) {
          await sql(
            `insert into chat_messages (id, user_id, companion_id, sender, content, vibe, card_kind, card_ref, card_title)
             values ($1,$2,$3,'soraya',$4,$5,$6,$7,$8)`,
            [cardId, user.id, companion.id, cardText, vibe, card.kind, card.id, card.title],
          );
          send("card", { id: cardId, sender: "soraya", content: cardText, vibe, card });
        }
        send("done", {
          id: sorayaId,
          sender: "soraya",
          content: reply,
          vibe,
          language,
          companionId: companion.id,
          companionName: companion.name,
        });
      } catch (err) {
        send("error", { error: err instanceof Error ? err.message : "Message did not send" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "private, no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
