import { requireFounder } from "@/lib/auth";
import { foundingStats } from "@/lib/club";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";
import { integrationStatus } from "@/lib/integrations";
import { mailConfigured } from "@/lib/mailer";
import { NextResponse } from "next/server";

/** Waitlist rows the app seeded for demos; they are never shown as real sign-ups. */
const SEEDED_WAITLIST_IDS = [
  "71111111-1111-4111-8111-111111111001",
  "71111111-1111-4111-8111-111111111002",
  "71111111-1111-4111-8111-111111111003",
];

const PRICE = { founding: 19, inner: 29 } as const;

export async function GET() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  const founding = await foundingStats();

  // Real members only: no sample accounts and no founder.
  const byStatus = await sql<{ tier: string; status: string | null; n: string }>(
    `select tier, stripe_subscription_status as status, count(*)::text as n
     from users
     where is_sample = false and role <> 'founder'
     group by tier, stripe_subscription_status`,
  );
  const signups7d = await sql<{ n: string }>(
    `select count(*)::text as n from users
     where is_sample = false and role <> 'founder' and created_at > now() - interval '7 days'`,
  );
  const waitlist = await sql<{ email: string; created_at: string }>(
    `select email, created_at from waitlist
     where not (id = any($1::uuid[]))
     order by created_at desc limit 100`,
    [SEEDED_WAITLIST_IDS],
  );
  const waitlistCount = await sql<{ n: string }>(
    "select count(*)::text as n from waitlist where not (id = any($1::uuid[]))",
    [SEEDED_WAITLIST_IDS],
  );

  let accounts = 0;
  let active = 0;
  let trialing = 0;
  let pastDue = 0;
  let foundingActive = 0;
  let innerActive = 0;
  let foundingTrial = 0;
  let innerTrial = 0;
  for (const row of byStatus) {
    const n = Number(row.n);
    accounts += n;
    if (row.status === "active") {
      active += n;
      if (row.tier === "inner") innerActive += n;
      else if (row.tier === "founding") foundingActive += n;
    } else if (row.status === "trialing") {
      trialing += n;
      if (row.tier === "inner") innerTrial += n;
      else if (row.tier === "founding") foundingTrial += n;
    } else if (row.status === "past_due" || row.status === "unpaid") {
      pastDue += n;
    }
  }

  const integrations = await integrationStatus();
  return json({
    totalMembers: accounts,
    payingMembers: active,
    trialingMembers: trialing,
    pastDueMembers: pastDue,
    unsubscribedAccounts: Math.max(0, accounts - active - trialing - pastDue),
    foundingMembers: foundingActive + foundingTrial,
    innerMembers: innerActive + innerTrial,
    signupsLast7Days: Number(signups7d[0]?.n ?? 0),
    // Only subscriptions that are paying now count toward revenue; trials are shown separately.
    estimatedMrr: foundingActive * PRICE.founding + innerActive * PRICE.inner,
    trialMrrIfAllConvert: foundingTrial * PRICE.founding + innerTrial * PRICE.inner,
    remainingSpots: founding.remaining,
    seatCap: founding.cap,
    waitlistCount: Number(waitlistCount[0]?.n ?? 0),
    waitlist: waitlist.map((w) => ({ email: w.email, createdAt: String(w.created_at) })),
    integrations: { ...integrations, email: mailConfigured() ? "connected" : "missing" },
    voiceHint:
      integrations.tts === "browser"
        ? "Add OPENAI_API_KEY or ELEVENLABS_API_KEY to unlock a real human lounge voice."
        : null,
  });
}
