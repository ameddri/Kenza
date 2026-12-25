import { clearSessionCookie, destroySession, getSessionToken } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST() {
  await destroySession(await getSessionToken());
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  clearSessionCookie(response);
  return response;
}
