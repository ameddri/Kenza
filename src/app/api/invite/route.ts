import { AGE_CONFIRM_ERROR, ageConfirmed } from "@/lib/age";
import { applySessionCookie, createSession } from "@/lib/auth";
import { clientKey, error, rateLimit, readJson } from "@/lib/http";
import { acceptInvite } from "@/lib/invites";
import { cleanEmail, cleanName, cleanPassword } from "@/lib/validate";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "invite"), 8, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const email = cleanEmail(body?.email);
  const password = cleanPassword(body?.password);
  const name = cleanName(body?.name);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!email || !password || !name) return error("Name, email, and a password of 8+ characters are required");
  if (!ageConfirmed(body?.ageConfirmed)) return error(AGE_CONFIRM_ERROR);
  const result = await acceptInvite({ token, email, password, name });
  if (result === "bad-link") return error("This invite was already used or has expired. Ask for a new link.", 403);
  if (result === "email-taken") return error("That email already has an account. Sign in instead.");
  const response = NextResponse.json({ user: result }, { headers: { "cache-control": "private, no-store" } });
  applySessionCookie(response, await createSession(result.id));
  return response;
}
