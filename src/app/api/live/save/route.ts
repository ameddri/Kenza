import { requireMember } from "@/lib/auth";
import { loadCompanionWindow } from "@/lib/companion-windows";
import { newId } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

// Keeps what was said on a live call in the chat history, so she remembers it next time.
export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`live-save:${user.id}`, 60, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  let companion;
  try {
    companion = await loadCompanionWindow(user.id, typeof body?.companionId === "string" ? body.companionId : null);
  } catch {
    return error("Open a companion window first", 404);
  }
  for (const sender of ["member", "soraya"] as const) {
    const value = body?.[sender];
    const content = typeof value === "string" ? value.trim().slice(0, 2000) : "";
    if (!content) continue;
    await sql(
      `insert into chat_messages (id, user_id, companion_id, sender, content, vibe) values ($1,$2,$3,$4,$5,$6)`,
      [newId(), user.id, companion.id, sender, content, companion.vibe],
    );
  }
  return json({ ok: true });
}
