import { ensureDb, sqlOne } from "./db";
import { dailyLimit, type UsageKind } from "./daily-limits";
import type { PublicUser } from "./types";

// Checks and counts in one statement, so parallel requests cannot slip past the limit.
export async function spendDaily(
  user: Pick<PublicUser, "id" | "role" | "tier">,
  kind: UsageKind,
  amount = 1,
): Promise<boolean> {
  if (user.role === "founder") return true;
  const limit = dailyLimit(user.tier, kind);
  if (amount > limit) return false;
  await ensureDb();
  const row = await sqlOne<{ used: number }>(
    `insert into daily_usage (user_id, day, kind, used)
     values ($1, (now() at time zone 'utc')::date, $2, $3)
     on conflict (user_id, day, kind) do update
       set used = daily_usage.used + excluded.used
       where daily_usage.used + excluded.used <= $4
     returning used`,
    [user.id, kind, amount, limit],
  );
  return Boolean(row);
}
