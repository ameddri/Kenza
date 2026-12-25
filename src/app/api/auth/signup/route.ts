import { AGE_CONFIRM_ERROR, ageConfirmed } from "@/lib/age";
import { applySessionCookie, createSession, createUser, findUserByEmail, isFounderEmail } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/account-mail";
import { error, rateLimit, readJson, clientKey } from "@/lib/http";
import { cleanEmail, cleanName, cleanPassword } from "@/lib/validate";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "signup"), 8, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const email = cleanEmail(body.email);
  const password = cleanPassword(body.password);
  const name = cleanName(body.name);
  if (!email || !password || !name) return error("Name, email, and a password of 8+ characters are required");
  if (!ageConfirmed(body.ageConfirmed)) return error(AGE_CONFIRM_ERROR);
  if (isFounderEmail(email)) return error("That email already has a seat. Sign in instead.");
  if (await findUserByEmail(email)) return error("That email already has a seat. Sign in instead.");
  const user = await createUser({ email, password, name });
  await sql("update users set age_confirmed_at = now() where id = $1", [user.id]);
  // A slow or missing mail provider must never block joining.
  void sendVerificationEmail(request, user).catch(() => undefined);
  const token = await createSession(user.id);
  const response = NextResponse.json({ user }, { headers: { "cache-control": "private, no-store" } });
  applySessionCookie(response, token);
  return response;
}
