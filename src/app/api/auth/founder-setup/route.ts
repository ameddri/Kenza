import { applySessionCookie, createSession, findFounder, toPublicUser } from "@/lib/auth";
import { founderPasswordIsSet, setFounderPasswordOnce } from "@/lib/founder-password";
import { callerMaySetFounderPassword } from "@/lib/founder-setup-auth";
import { error, json, rateLimit, readJson, clientKey } from "@/lib/http";
import { cleanPassword } from "@/lib/validate";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  return json({ setupOpen: await callerMaySetFounderPassword(request) });
}

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "founder-setup"), 6, 60_000)) return error("Please wait a moment", 429);
  if (!(await callerMaySetFounderPassword(request))) {
    if (await founderPasswordIsSet()) return error("Founder password is already set", 409);
    return error("Founder setup is closed", 403);
  }
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const password = cleanPassword(body.password);
  const confirm = typeof body.confirm === "string" ? body.confirm : "";
  if (!password) return error("Choose a founder password of 8+ characters");
  if (password !== confirm) return error("Those passwords do not match");
  try {
    await setFounderPasswordOnce(password);
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not save the founder password", 409);
  }
  const founder = await findFounder();
  if (!founder || founder.role !== "founder") return error("Founder account is unavailable", 500);
  const user = toPublicUser(founder);
  const token = await createSession(user.id);
  const response = NextResponse.json({ user }, { headers: { "cache-control": "private, no-store" } });
  applySessionCookie(response, token);
  return response;
}
