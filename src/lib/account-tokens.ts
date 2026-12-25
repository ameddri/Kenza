import { sql, sqlOne } from "./db";
import { newId, randomToken, sha256 } from "./crypto";

export type TokenKind = "reset" | "verify";

const TTL_MINUTES: Record<TokenKind, number> = {
  reset: 60,
  verify: 60 * 24 * 3,
};

/** Creates a single-use token and returns the raw value (only its hash is stored). */
export async function issueToken(userId: string, kind: TokenKind): Promise<string> {
  const token = randomToken(32);
  const expires = new Date(Date.now() + TTL_MINUTES[kind] * 60_000);
  // Only the newest token of a kind stays valid.
  await sql("delete from auth_tokens where user_id = $1 and kind = $2 and used_at is null", [userId, kind]);
  await sql(
    "insert into auth_tokens (id, user_id, kind, token_hash, expires_at) values ($1,$2,$3,$4,$5)",
    [newId(), userId, kind, sha256(token), expires.toISOString()],
  );
  return token;
}

/** Marks a token used and returns its user id, or null when it is unknown, used, or expired. */
export async function consumeToken(token: string, kind: TokenKind): Promise<string | null> {
  if (!token || token.length > 200) return null;
  const row = await sqlOne<{ user_id: string }>(
    `update auth_tokens set used_at = now()
     where token_hash = $1 and kind = $2 and used_at is null and expires_at > now()
     returning user_id`,
    [sha256(token), kind],
  );
  return row?.user_id ?? null;
}

/** True when the user asked for a token of this kind less than `seconds` ago. */
export async function recentlyIssued(userId: string, kind: TokenKind, seconds: number): Promise<boolean> {
  const row = await sqlOne<{ n: string }>(
    `select count(*)::text as n from auth_tokens
     where user_id = $1 and kind = $2 and created_at > now() - ($3 || ' seconds')::interval`,
    [userId, kind, String(seconds)],
  );
  return Number(row?.n ?? 0) > 0;
}
