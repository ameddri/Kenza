import { AGE_CONFIRM_ERROR, ageConfirmed } from "@/lib/age";
import { ensureDb, sql } from "@/lib/db";
import { newId } from "@/lib/crypto";
import { inviteOnly } from "@/lib/site-gate";
import { error, json, rateLimit, readJson, clientKey } from "@/lib/http";
import { cleanEmail } from "@/lib/validate";

export async function POST(request: Request) {
  if (inviteOnly()) return error("Kenza Club is invite-only for now", 403);
  if (!rateLimit(clientKey(request, "waitlist"), 8, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const email = cleanEmail(body?.email);
  if (!email) return error("A valid email is required");
  if (!ageConfirmed(body?.ageConfirmed)) return error(AGE_CONFIRM_ERROR);
  await ensureDb();
  await sql(
    `insert into waitlist (id, email, age_confirmed) values ($1, $2, true)
     on conflict (email) do update set age_confirmed = true`,
    [newId(), email],
  );
  return json({ ok: true });
}
