import { ensureDb, sql, sqlOne } from "./db";
import { FOUNDING_CAP } from "./types";

export async function foundingStats() {
  await ensureDb();
  const row = await sqlOne<{ n: string }>(
    `select count(*)::text as n from users
     where is_sample = false and tier in ('founding', 'inner')`,
  );
  const taken = Number(row?.n ?? 0);
  return {
    cap: FOUNDING_CAP,
    taken,
    remaining: Math.max(0, FOUNDING_CAP - taken),
  };
}

export async function loadTasks(userId: string) {
  const rows = await sql<{
    id: string;
    title: string;
    category: string;
    is_priority: boolean;
    completed: boolean;
  }>("select id, title, category, is_priority, completed from tasks where user_id = $1 order by created_at asc", [
    userId,
  ]);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    isPriority: r.is_priority,
    completed: r.completed,
  }));
}
