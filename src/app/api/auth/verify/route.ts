import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/account-mail";
import { consumeToken, recentlyIssued } from "@/lib/account-tokens";
import { ensureDb, sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { siteOrigin } from "@/lib/mailer";

/** The link in the verification email lands here. */
export async function GET(request: Request) {
  await ensureDb();
  const token = new URL(request.url).searchParams.get("token")?.trim() ?? "";
  const userId = await consumeToken(token, "verify");
  const origin = siteOrigin(request);
  if (!userId) return NextResponse.redirect(`${origin}/verify?status=expired`);
  await sql("update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1", [userId]);
  return NextResponse.redirect(`${origin}/verify?status=ok`);
}

/** Sends (or resends) the verification email to the signed-in member. */
export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (user.emailVerified) return json({ ok: true, alreadyVerified: true });
  if (await recentlyIssued(user.id, "verify", 60)) return error("We just sent one. Give it a minute.", 429);
  const result = await sendVerificationEmail(request, user);
  return json({ ok: true, delivered: result.delivered });
}
