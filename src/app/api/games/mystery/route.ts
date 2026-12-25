import { requireMember } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { sql, sqlOne } from "@/lib/db";
import { awardXp, MYSTERIES } from "@/lib/games";
import { mysteryReaction } from "@/lib/games-reactions";
import { error, json, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "");
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);

  if (body?.action === "start") {
    const puzzle = MYSTERIES[Math.floor(Math.random() * MYSTERIES.length)];
    const id = newId();
    await sql(
      "insert into mystery_rounds (id, user_id, puzzle_id, clues_shown) values ($1,$2,$3,1)",
      [id, user.id, puzzle.id],
    );
    return json({
      roundId: id,
      clues: puzzle.clues.slice(0, 1),
      remaining: puzzle.clues.length - 1,
      maxClues: puzzle.clues.length,
    });
  }

  const roundId = typeof body?.roundId === "string" ? body.roundId : "";
  const round = await sqlOne<{
    id: string;
    user_id: string;
    puzzle_id: string;
    clues_shown: number;
    solved: boolean;
  }>("select * from mystery_rounds where id = $1", [roundId]);
  if (!round || round.user_id !== user.id) return error("Round not found", 404);
  const puzzle = MYSTERIES.find((p) => p.id === round.puzzle_id);
  if (!puzzle) return error("Puzzle missing", 404);

  if (body?.action === "clue") {
    if (round.solved) return error("Already solved");
    const next = Math.min(puzzle.clues.length, round.clues_shown + 1);
    await sql("update mystery_rounds set clues_shown = $1 where id = $2", [next, round.id]);
    return json({
      clues: puzzle.clues.slice(0, next),
      remaining: puzzle.clues.length - next,
    });
  }

  const guess = typeof body?.guess === "string" ? normalize(body.guess) : "";
  if (!guess) return error("Take a guess");
  const answers = [puzzle.answer, ...puzzle.aliases].map(normalize);
  const correct = answers.includes(guess);
  if (!correct) {
    return json({
      correct: false,
      reaction: mysteryReaction({ memberKey: user.id, correct: false, cluesShown: round.clues_shown }),
    });
  }
  await sql("update mystery_rounds set solved = true where id = $1", [round.id]);
  const xp = Math.max(25, 90 - (round.clues_shown - 1) * 8);
  const award = await awardXp(user.id, xp, "mystery", round.clues_shown);
  return json({
    correct: true,
    answer: puzzle.answer,
    reaction: mysteryReaction({
      memberKey: user.id,
      correct: true,
      cluesShown: round.clues_shown,
      answer: puzzle.answer,
    }),
    ...award,
  });
}
