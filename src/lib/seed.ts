import { sql, sqlOne } from "./db";
import { hashPassword, randomToken } from "./crypto";

const FOUNDER_ID = "11111111-1111-4111-8111-111111111001";

async function insertUser(input: {
  id: string;
  email: string;
  name: string;
  role: string;
  tier: string;
  memberNumber: number | null;
  xp: number;
  streak: number;
}) {
  const existing = await sqlOne<{ id: string }>("select id from users where email = $1 or id = $2", [input.email, input.id]);
  if (existing) return existing.id;
  const passwordHash = await hashPassword(randomToken(18));
  await sql(
    `insert into users (id, email, password_hash, name, role, tier, member_number, xp, streak, last_play_date, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,current_date,true)
     on conflict (email) do nothing`,
    [
      input.id,
      input.email,
      passwordHash,
      input.name,
      input.role,
      input.tier,
      input.memberNumber,
      input.xp,
      input.streak,
    ],
  );
  const row = await sqlOne<{ id: string }>("select id from users where email = $1", [input.email]);
  return row?.id ?? input.id;
}

export async function seedClub() {
  await sql(`insert into member_counter (id, next_number) values (1, 1) on conflict (id) do nothing`);

  await insertUser({
    id: FOUNDER_ID,
    email: "founder@soraya.club",
    name: "Soraya",
    role: "founder",
    tier: "inner",
    memberNumber: 1,
    xp: 0,
    streak: 0,
  });

  // Number 1 belongs to the founder, so real members start at 2.
  await sql(`update member_counter set next_number = greatest(next_number, 2) where id = 1`);
}
