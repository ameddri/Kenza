import { NextResponse } from "next/server";
import { applySessionCookie, createSession, toPublicUser, type UserRow } from "@/lib/auth";
import { consumeToken } from "@/lib/account-tokens";
import { hashPassword } from "@/lib/crypto";
import { ensureDb, sql, sqlOne } from "@/lib/db";
import { clientKey, error, rateLimit, readJson } from "@/lib/http";
import { cleanPassword } from "@/lib/validate";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "reset"), 8, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  const password = cleanPassword(body?.password);
  if (!password) return error("Choose a password of 8+ characters");
  if (typeof body?.confirm === "string" && body.confirm !== password) return error("Those passwords do not match");
  await ensureDb();
  const userId = await consumeToken(token, "reset");
  if (!userId) return error("This reset link has expired or was already used. Ask for a new one.", 410);
  const row = await sqlOne<UserRow>("select * from users where id = $1", [userId]);
  if (!row || row.role === "founder" || row.is_sample) return error("This account can't be reset here", 403);
  await sql("update users set password_hash = $1, email_verified_at = coalesce(email_verified_at, now()) where id = $2", [
    await hashPassword(password),
    userId,
  ]);
  // Sign out every other device, then sign this one in.
  await sql("delete from sessions where user_id = $1", [userId]);
  const fresh = await sqlOne<UserRow>("select * from users where id = $1", [userId]);
  const token2 = await createSession(userId);
  const response = NextResponse.json(
    { user: toPublicUser(fresh ?? row) },
    { headers: { "cache-control": "private, no-store" } },
  );
  applySessionCookie(response, token2);
  return response;
}
