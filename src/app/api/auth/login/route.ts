import { applySessionCookie, authenticate, createSession, isFounderEmail } from "@/lib/auth";
import { error, rateLimit, readJson, clientKey } from "@/lib/http";
import { cleanEmail, cleanPassword } from "@/lib/validate";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "login"), 12, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const founderAttempt = Boolean(email && isFounderEmail(email));
  const founderPasswordOk = password.length >= 1 && password.length <= 200;
  if (!email || (!founderAttempt && !cleanPassword(password)) || (founderAttempt && !founderPasswordOk)) {
    return error("Email or password is incorrect", 401);
  }
  const user = await authenticate(email, password);
  if (!user) return error("Email or password is incorrect", 401);
  const token = await createSession(user.id);
  const response = NextResponse.json({ user }, { headers: { "cache-control": "private, no-store" } });
  applySessionCookie(response, token);
  return response;
}
