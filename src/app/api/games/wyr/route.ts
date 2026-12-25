import { requireMember } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { sql, sqlOne } from "@/lib/db";
import { awardXp, WYR } from "@/lib/games";
import { wyrReaction } from "@/lib/games-reactions";
import { error, json, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

async function splits(promptId: string) {
  const rows = await sql<{ choice: string; n: string }>(
    `select choice, count(*)::text as n from wyr_votes where prompt_id = $1 group by choice`,
    [promptId],
  );
  const left = Number(rows.find((r) => r.choice === "left")?.n ?? 0);
  const right = Number(rows.find((r) => r.choice === "right")?.n ?? 0);
  const total = left + right;
  return {
    left: total ? Math.round((left / total) * 100) : 50,
    right: total ? Math.round((right / total) * 100) : 50,
    total,
  };
}

export async function GET() {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const voted = await sql<{ prompt_id: string; choice: string }>(
    "select prompt_id, choice from wyr_votes where user_id = $1",
    [user.id],
  );
  const votedMap = Object.fromEntries(voted.map((v) => [v.prompt_id, v.choice]));
  const prompts = [];
  for (const prompt of WYR) {
    prompts.push({ ...prompt, voted: votedMap[prompt.id] ?? null, splits: await splits(prompt.id) });
  }
  return json({ prompts });
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  const promptId = typeof body?.promptId === "string" ? body.promptId : "";
  const choice = body?.choice === "right" ? "right" : body?.choice === "left" ? "left" : null;
  const prompt = WYR.find((p) => p.id === promptId);
  if (!prompt || !choice) return error("Choose a side");
  const existing = await sqlOne("select id from wyr_votes where user_id = $1 and prompt_id = $2", [user.id, promptId]);
  let award = null;
  if (!existing) {
    await sql(`insert into wyr_votes (id, user_id, prompt_id, choice) values ($1,$2,$3,$4)`, [
      newId(),
      user.id,
      promptId,
      choice,
    ]);
    award = await awardXp(user.id, 12, "wyr", 1);
  }
  const heat = choice === "left" ? prompt.heatLeft : prompt.heatRight;
  const notes = choice === "left" ? prompt.notesLeft : prompt.notesRight;
  const note = notes[Math.floor(Math.random() * notes.length)] ?? (choice === "left" ? prompt.takeLeft : prompt.takeRight);
  return json({
    take: wyrReaction({ memberKey: user.id, heat, note }),
    heat,
    splits: await splits(promptId),
    award,
  });
}
