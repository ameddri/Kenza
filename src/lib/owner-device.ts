import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import { randomToken, sha256 } from "./crypto";
import { ensureDb, sql, sqlOne } from "./db";
import { inviteOnly } from "./site-gate";

const COOKIE = "kenza_owner_device";
const DAYS = 365;

async function knownDevice(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  await ensureDb();
  return Boolean(await sqlOne("select 1 as ok from owner_devices where token_hash = $1", [sha256(token)]));
}

/** Asked before the password is looked at, so a stranger can't even test guesses.
 *  If every known browser is lost, OWNER_ANY_DEVICE=yes lets the founder back in; relock the site first. */
export async function ownerMaySignInHere(): Promise<boolean> {
  if (!inviteOnly() || process.env.OWNER_ANY_DEVICE?.trim().toLowerCase() === "yes") return true;
  if (await knownDevice()) return true;
  return (await getCurrentUser())?.role === "founder";
}

/** Only for a response to someone who is already signed in as the founder. */
export async function rememberOwnerDevice(response: NextResponse): Promise<void> {
  if (await knownDevice()) return;
  const token = randomToken();
  await ensureDb();
  await sql("insert into owner_devices (token_hash) values ($1)", [sha256(token)]);
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}
