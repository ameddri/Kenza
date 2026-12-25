import { requireMember } from "@/lib/auth";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const rows = await sql<{
    name: string;
    xp: number;
    streak: number;
    tier: string;
    member_number: number | null;
  }>(
    `select name, xp, streak, tier, member_number from users
     where is_sample = false
       and role <> 'founder'
       and tier in ('founding','inner')
       and stripe_subscription_status in ('active','trialing')
       and email not like 'preview.%'
     order by xp desc, member_number asc
     limit 12`,
  );
  return json({
    leaders: rows.map((r, i) => ({
      rank: i + 1,
      name: r.name,
      xp: r.xp,
      streak: r.streak,
      inner: r.tier === "inner",
      memberNumber: r.member_number,
    })),
    you: { xp: user.xp, streak: user.streak },
  });
}
