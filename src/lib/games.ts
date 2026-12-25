import { ensureDb, sql, sqlOne } from "./db";
import { newId } from "./crypto";
import { MYSTERIES, TRIVIA, WYR } from "./games-data";
import { todayUtc } from "./validate";

export async function awardXp(userId: string, xp: number, game: string, score: number) {
  await ensureDb();
  const today = todayUtc();
  const user = await sqlOne<{ last_play_date: string | Date | null; streak: number }>(
    "select last_play_date, streak from users where id = $1",
    [userId],
  );
  const last = user?.last_play_date ? String(user.last_play_date).slice(0, 10) : null;
  let streak = user?.streak ?? 0;
  if (last !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (!last && streak > 0) {
      // Seeded members already have a streak; first play today keeps it alive.
    } else {
      streak = last === yesterday ? streak + 1 : 1;
    }
  }
  await sql("update users set xp = xp + $1, streak = $2, last_play_date = $3 where id = $4", [
    xp,
    streak,
    today,
    userId,
  ]);
  await sql(
    "insert into game_rounds (id, user_id, game, score, xp_earned) values ($1,$2,$3,$4,$5)",
    [newId(), userId, game, score, xp],
  );
  const updated = await sqlOne<{ xp: number; streak: number }>("select xp, streak from users where id = $1", [userId]);
  return { xpEarned: xp, totalXp: updated?.xp ?? 0, streak: updated?.streak ?? streak };
}

export function triviaDeck() {
  const shuffled = [...TRIVIA].sort(() => Math.random() - 0.5).slice(0, 8);
  return shuffled;
}

export function triviaByIds(ids: string[]) {
  return ids.map((id) => TRIVIA.find((q) => q.id === id)).filter(Boolean);
}

export { MYSTERIES, TRIVIA, WYR };
