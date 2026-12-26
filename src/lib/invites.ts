import { createUser, findUserByEmail, assignMemberNumber, isFounderEmail } from "./auth";
import { newId, randomToken, sha256 } from "./crypto";
import { ensureDb, sql, sqlOne } from "./db";
import type { PublicUser } from "./types";

export const INVITE_DAYS = 3;
export const GUEST_DAYS = 7;

export type InviteRow = {
  id: string;
  label: string;
  expires_at: string;
  used_at: string | null;
  email: string | null;
  guest_until: string | null;
};

export async function createInvite(label: string): Promise<string> {
  await ensureDb();
  const token = randomToken(24);
  await sql(
    `insert into invites (id, token_hash, label, expires_at) values ($1, $2, $3, now() + make_interval(days => $4))`,
    [newId(), sha256(token), label, INVITE_DAYS],
  );
  return token;
}

export async function listInvites(): Promise<InviteRow[]> {
  await ensureDb();
  return sql<InviteRow>(
    `select i.id, i.label, i.expires_at, i.used_at, u.email, u.guest_until
     from invites i left join users u on u.id = i.used_by order by i.created_at desc limit 50`,
  );
}

/** Kills an unused link, or ends the access of the guest who used it. */
export async function removeInvite(id: string): Promise<void> {
  await ensureDb();
  const row = await sqlOne<{ used_by: string | null }>("select used_by from invites where id = $1", [id]);
  if (row?.used_by) {
    await sql("delete from sessions where user_id in (select id from users where id = $1 and guest_until is not null)", [row.used_by]);
    await sql("update users set guest_until = now() where id = $1 and guest_until is not null", [row.used_by]);
  }
  await sql("delete from invites where id = $1", [id]);
}

export async function acceptInvite(input: {
  token: string;
  email: string;
  password: string;
  name: string;
}): Promise<PublicUser | "bad-link" | "email-taken"> {
  await ensureDb();
  const taken = isFounderEmail(input.email) || Boolean(await findUserByEmail(input.email));
  // Claimed in one statement, so one link can never let two people in.
  const claimed = await sqlOne<{ id: string }>(
    `update invites set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning id`,
    [sha256(input.token)],
  );
  if (!claimed) return "bad-link";
  const release = () => sql("update invites set used_at = null where id = $1", [claimed.id]);
  if (taken) {
    await release();
    return "email-taken";
  }
  try {
    const user = await createUser({ email: input.email, password: input.password, name: input.name });
    await assignMemberNumber(user.id);
    await sql(
      `update users set tier = 'inner', stripe_subscription_status = 'trialing', age_confirmed_at = now(),
         guest_until = now() + make_interval(days => $2) where id = $1`,
      [user.id, GUEST_DAYS],
    );
    await sql("update invites set used_by = $1 where id = $2", [user.id, claimed.id]);
    return { ...user, tier: "inner", subscriptionStatus: "trialing" };
  } catch (err) {
    await release();
    throw err;
  }
}
