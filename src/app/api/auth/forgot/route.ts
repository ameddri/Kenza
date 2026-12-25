import { findUserByEmail } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/account-mail";
import { recentlyIssued } from "@/lib/account-tokens";
import { clientKey, error, json, rateLimit, readJson } from "@/lib/http";
import { cleanEmail } from "@/lib/validate";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "forgot"), 5, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const email = cleanEmail(body?.email);
  if (!email) return error("Enter the email you joined with");
  const row = await findUserByEmail(email);
  // Founder and sample accounts reset elsewhere; answer the same way so emails can't be probed.
  if (row && row.role !== "founder" && !row.is_sample && !(await recentlyIssued(row.id, "reset", 60))) {
    await sendPasswordResetEmail(request, row);
  }
  return json({ ok: true });
}
