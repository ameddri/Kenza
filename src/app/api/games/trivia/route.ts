import { requireMember } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { sql, sqlOne } from "@/lib/db";
import { awardXp, triviaByIds, triviaDeck, TRIVIA } from "@/lib/games";
import { triviaFinishLine, triviaReaction } from "@/lib/games-reactions";
import { error, json, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (body?.action === "start") {
    const deck = triviaDeck();
    const id = newId();
    await sql("insert into trivia_rounds (id, user_id, question_ids) values ($1,$2,$3)", [
      id,
      user.id,
      deck.map((q) => q.id).join(","),
    ]);
    return json({
      roundId: id,
      questions: deck.map((q) => ({ id: q.id, category: q.category, prompt: q.prompt, choices: q.choices })),
    });
  }

  const roundId = typeof body?.roundId === "string" ? body.roundId : "";
  if (body?.action === "answer") {
    const round = await sqlOne<{ question_ids: string; user_id: string }>(
      "select question_ids, user_id from trivia_rounds where id = $1",
      [roundId],
    );
    if (!round || round.user_id !== user.id) return error("Round not found", 404);
    const questions = triviaByIds(round.question_ids.split(","));
    const index = Number(body?.index);
    const choice = Number(body?.choice);
    const question = questions[index];
    if (!question || !Number.isInteger(index) || index < 0) return error("Question not found", 404);
    const timedOut = choice < 0;
    const correct = !timedOut && question.answer === choice;
    return json({
      correct,
      reaction: triviaReaction({
        memberKey: user.id,
        correct,
        timedOut,
        wildcard: question.category === "Wildcards",
      }),
    });
  }

  const answers = Array.isArray(body?.answers) ? body.answers : [];
  const round = await sqlOne<{ question_ids: string; user_id: string }>(
    "select question_ids, user_id from trivia_rounds where id = $1",
    [roundId],
  );
  if (!round || round.user_id !== user.id) return error("Round not found", 404);
  const questions = triviaByIds(round.question_ids.split(","));
  let score = 0;
  const results = questions.map((q, i) => {
    const choice = Number(answers[i]);
    const correct = q!.answer === choice;
    if (correct) score += 1;
    return {
      correct,
      answer: q!.answer,
      reaction: triviaReaction({
        memberKey: user.id,
        correct,
        timedOut: choice < 0,
        wildcard: q!.category === "Wildcards",
      }),
    };
  });
  const xp = 20 + score * 15;
  const award = await awardXp(user.id, xp, "trivia", score);
  await sql("delete from trivia_rounds where id = $1", [roundId]);
  return json({
    score,
    total: questions.length,
    results,
    hostLine: triviaFinishLine({ memberKey: user.id, score, total: questions.length }),
    ...award,
  });
}

export async function GET() {
  return json({ categories: [...new Set(TRIVIA.map((q) => q.category))] });
}
