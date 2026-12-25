import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ensureDb, sql, sqlOne } from "./db";
import { hashPassword, newId, randomToken, secretsEqual, sha256, verifyPassword } from "./crypto";
import { founderPasswordMatches } from "./founder-password";
import { subscriptionAllowsAccess } from "./membership";
import type { PublicUser, Role, Tier, Vibe } from "./types";
import { isPaid } from "./types";

export const FOUNDER_EMAIL = "founder@soraya.club";
export const LEGACY_FOUNDER_EMAIL = "founder@kenza.club";

const COOKIE = "soraya_session";
const SESSION_DAYS = 30;

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: Role;
  tier: Tier;
  member_number: number | null;
  xp: number;
  streak: number;
  vibe: Vibe;
  is_sample: boolean;
  stripe_subscription_id: string | null;
  stripe_subscription_status: string | null;
  stripe_customer_id?: string | null;
  email_verified_at?: string | Date | null;
  trial_ends_at?: string | Date | null;
  current_period_end?: string | Date | null;
  cancel_at_period_end?: boolean | null;
};

function isoOrNull(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    tier: row.tier,
    memberNumber: row.member_number,
    xp: row.xp,
    streak: row.streak,
    vibe: row.vibe,
    isSample: row.is_sample,
    subscriptionStatus: row.stripe_subscription_status,
    emailVerified: Boolean(row.email_verified_at) || row.role === "founder",
    trialEndsAt: isoOrNull(row.trial_ends_at),
    currentPeriodEnd: isoOrNull(row.current_period_end),
    cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
    hasBillingAccount: Boolean(row.stripe_customer_id),
  };
}

export function founderKeyConfigured(): boolean {
  return Boolean(process.env.KENZA_FOUNDER_KEY?.trim());
}

function founderKeyMatches(password: string): boolean {
  const expected = process.env.KENZA_FOUNDER_KEY?.trim() ?? "";
  if (!expected || !password) return false;
  return secretsEqual(password, expected);
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  role?: Role;
  tier?: Tier;
  isSample?: boolean;
  memberNumber?: number | null;
}): Promise<PublicUser> {
  await ensureDb();
  const id = newId();
  const passwordHash = await hashPassword(input.password);
  await sql(
    `insert into users (id, email, password_hash, name, role, tier, member_number, is_sample)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      input.email,
      passwordHash,
      input.name,
      input.role ?? "member",
      input.tier ?? "none",
      input.memberNumber ?? null,
      input.isSample ?? false,
    ],
  );
  const row = await sqlOne<UserRow>("select * from users where id = $1", [id]);
  if (!row) throw new Error("Could not create member");
  return toPublicUser(row);
}

export function isFounderEmail(email: string): boolean {
  return email === FOUNDER_EMAIL || email === LEGACY_FOUNDER_EMAIL;
}

export type { UserRow };

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  await ensureDb();
  return sqlOne<UserRow>("select * from users where email = $1", [email]);
}

export async function findFounder(): Promise<UserRow | null> {
  return (await findUserByEmail(FOUNDER_EMAIL)) ?? (await findUserByEmail(LEGACY_FOUNDER_EMAIL));
}

export async function authenticate(email: string, password: string): Promise<PublicUser | null> {
  if (isFounderEmail(email)) {
    const row = await findFounder();
    if (row?.role !== "founder") return null;
    if (await founderPasswordMatches(password)) return toPublicUser(row);
    if (founderKeyMatches(password)) return toPublicUser(row);
    return null;
  }
  const row = await findUserByEmail(email);
  if (!row) return null;
  if (row.role === "founder") return null;
  if (row.is_sample) return null;
  const ok = await verifyPassword(password, row.password_hash);
  return ok ? toPublicUser(row) : null;
}

export async function createSession(userId: string): Promise<string> {
  await ensureDb();
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)`,
    [newId(), userId, sha256(token), expires.toISOString()],
  );
  return token;
}

export function applySessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function destroySession(token: string | undefined) {
  if (!token) return;
  await ensureDb();
  await sql("delete from sessions where token_hash = $1", [sha256(token)]);
}

export async function getSessionToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(COOKIE)?.value;
}

export async function getUserFromToken(token: string | undefined): Promise<PublicUser | null> {
  if (!token) return null;
  await ensureDb();
  const row = await sqlOne<UserRow>(
    `select u.* from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  if (!row) return null;
  return toPublicUser(row);
}

export function userCanEnterClub(row: UserRow): boolean {
  if (row.role === "founder") return true;
  if (!isPaid(row.tier)) return false;
  return subscriptionAllowsAccess(row.stripe_subscription_status);
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  return getUserFromToken(await getSessionToken());
}

export async function requireUser(): Promise<PublicUser | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  return user;
}

export async function requireMember(): Promise<PublicUser | NextResponse> {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  if (user.role === "founder") return user;
  const row = await sqlOne<UserRow>("select * from users where id = $1", [user.id]);
  if (!row || !userCanEnterClub(row)) {
    return NextResponse.json({ error: "Membership required" }, { status: 403 });
  }
  return toPublicUser(row);
}

export async function requireFounder(): Promise<PublicUser | NextResponse> {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  if (user.role !== "founder") {
    return NextResponse.json({ error: "Founder access only" }, { status: 403 });
  }
  return user;
}

export async function assignMemberNumber(userId: string): Promise<number> {
  const existing = await sqlOne<{ member_number: number | null }>(
    "select member_number from users where id = $1",
    [userId],
  );
  if (existing?.member_number) return existing.member_number;
  const row = await sqlOne<{ n: number }>(
    `update member_counter set next_number = next_number + 1 where id = 1 returning next_number - 1 as n`,
  );
  const number = row?.n ?? 1;
  await sql("update users set member_number = $1 where id = $2 and member_number is null", [number, userId]);
  const updated = await sqlOne<{ member_number: number }>("select member_number from users where id = $1", [userId]);
  return updated?.member_number ?? number;
}

export async function grantMembership(
  userId: string,
  tier: Tier,
  input?: {
    customerId?: string | null;
    subscriptionId?: string | null;
    subscriptionStatus?: string | null;
    billing?: BillingDates | null;
  },
) {
  if (tier !== "founding" && tier !== "inner") return;
  const status = input?.subscriptionStatus ?? null;
  if (!subscriptionAllowsAccess(status)) return;
  await assignMemberNumber(userId);
  await sql(
    `update users
     set tier = $1,
         stripe_customer_id = coalesce($2, stripe_customer_id),
         stripe_subscription_id = coalesce($3, stripe_subscription_id),
         stripe_subscription_status = $4
     where id = $5`,
    [tier, input?.customerId ?? null, input?.subscriptionId ?? null, status, userId],
  );
  if (input?.billing) await saveBillingDates(userId, input.billing);
}

export type BillingDates = {
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

export async function saveBillingDates(userId: string, billing: BillingDates) {
  await sql(
    `update users
     set trial_ends_at = $1,
         current_period_end = $2,
         cancel_at_period_end = $3
     where id = $4`,
    [billing.trialEndsAt, billing.currentPeriodEnd, billing.cancelAtPeriodEnd, userId],
  );
}

export async function syncSubscriptionAccess(input: {
  subscriptionId: string;
  customerId?: string | null;
  status: string;
  userId?: string | null;
  tier?: Tier | null;
  billing?: BillingDates | null;
}) {
  const row = input.userId
    ? await sqlOne<{ id: string; role: string }>("select id, role from users where id = $1", [input.userId])
    : await sqlOne<{ id: string; role: string }>(
        "select id, role from users where stripe_subscription_id = $1",
        [input.subscriptionId],
      );
  if (!row || row.role === "founder") return;
  if (input.billing) await saveBillingDates(row.id, input.billing);
  if (subscriptionAllowsAccess(input.status)) {
    const tier = input.tier === "inner" || input.tier === "founding" ? input.tier : null;
    if (tier) {
      await grantMembership(row.id, tier, {
        customerId: input.customerId,
        subscriptionId: input.subscriptionId,
        subscriptionStatus: input.status,
        billing: input.billing,
      });
      return;
    }
    await sql(
      `update users
       set stripe_subscription_id = $1,
           stripe_customer_id = coalesce($2, stripe_customer_id),
           stripe_subscription_status = $3
       where id = $4`,
      [input.subscriptionId, input.customerId ?? null, input.status, row.id],
    );
    return;
  }
  await sql(
    `update users
     set tier = 'none',
         stripe_subscription_status = $1
     where id = $2 and role <> 'founder'`,
    [input.status, row.id],
  );
}

export { COOKIE as SESSION_COOKIE };
