import { requireFounder } from "@/lib/auth";
import { foundingStats } from "@/lib/club";
import { PLAN_CENTS } from "@/lib/membership";
import { sql, sqlOne } from "@/lib/db";
import { json } from "@/lib/http";
import { integrationStatus } from "@/lib/integrations";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  const founding = await foundingStats();
  const members = await sqlOne<{ n: string }>(
    `select count(*)::text as n from users where is_sample = false`,
  );
  const foundingCount = await sqlOne<{ n: string }>(
    `select count(*)::text as n from users where is_sample = false and tier = 'founding'`,
  );
  const innerCount = await sqlOne<{ n: string }>(
    `select count(*)::text as n from users where is_sample = false and tier = 'inner' and guest_until is null`,
  );
  const waitlist = await sql<{ email: string; created_at: string }>(
    "select email, created_at from waitlist order by created_at desc limit 100",
  );
  const foundingN = Number(foundingCount?.n ?? 0);
  const innerN = Number(innerCount?.n ?? 0);
  const integrations = await integrationStatus();
  return json({
    totalMembers: Number(members?.n ?? 0),
    foundingMembers: foundingN,
    innerMembers: innerN,
    estimatedMrr: Math.round((foundingN + innerN) * PLAN_CENTS) / 100,
    remainingSpots: founding.remaining,
    waitlist: waitlist.map((w) => ({ email: w.email, createdAt: String(w.created_at) })),
    integrations,
    voiceHint:
      integrations.tts === "browser"
        ? "Add OPENAI_API_KEY or ELEVENLABS_API_KEY to unlock a real human lounge voice."
        : null,
  });
}
