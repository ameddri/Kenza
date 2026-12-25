import { hashPassword, verifyPassword } from "./crypto";
import { ensureDb, sql, sqlOne } from "./db";

const FOUNDER_HASH_KEY = "founder_password_hash";

export async function loadFounderPasswordHash(): Promise<string | null> {
  await ensureDb();
  const row = await sqlOne<{ value: string }>("select value from app_kv where key = $1", [FOUNDER_HASH_KEY]);
  return row?.value?.trim() ? row.value : null;
}

export async function founderPasswordIsSet(): Promise<boolean> {
  return Boolean(await loadFounderPasswordHash());
}

export async function founderPasswordMatches(password: string): Promise<boolean> {
  const stored = await loadFounderPasswordHash();
  if (!stored || !password) return false;
  return verifyPassword(password, stored);
}

export async function setFounderPasswordOnce(password: string): Promise<void> {
  await ensureDb();
  const hash = await hashPassword(password);
  const inserted = await sqlOne<{ key: string }>(
    `insert into app_kv (key, value) values ($1, $2)
     on conflict (key) do nothing
     returning key`,
    [FOUNDER_HASH_KEY, hash],
  );
  if (!inserted) throw new Error("Founder password is already set");
}

export async function replaceFounderPassword(password: string): Promise<void> {
  await ensureDb();
  const hash = await hashPassword(password);
  await sql(
    `insert into app_kv (key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value`,
    [FOUNDER_HASH_KEY, hash],
  );
}
