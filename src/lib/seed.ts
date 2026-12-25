import { sql, sqlOne } from "./db";
import { hashPassword, newId, randomToken } from "./crypto";

const SAMPLE_MEMBERS = [
  { id: "11111111-1111-4111-8111-111111111107", email: "mira.sample@soraya.club", name: "Mira Chen", number: 7, xp: 1840, streak: 12, tier: "inner" },
  { id: "11111111-1111-4111-8111-111111111111", email: "julian.sample@soraya.club", name: "Julian Hart", number: 11, xp: 1625, streak: 9, tier: "founding" },
  { id: "11111111-1111-4111-8111-111111111118", email: "amara.sample@soraya.club", name: "Amara Sol", number: 18, xp: 1490, streak: 8, tier: "inner" },
  { id: "11111111-1111-4111-8111-111111111123", email: "theo.sample@soraya.club", name: "Theo Alvarez", number: 23, xp: 1210, streak: 5, tier: "founding" },
  { id: "11111111-1111-4111-8111-111111111131", email: "lena.sample@soraya.club", name: "Lena Okonkwo", number: 31, xp: 980, streak: 4, tier: "founding" },
];

const FOUNDER_ID = "11111111-1111-4111-8111-111111111001";
const DEMO_ID = "11111111-1111-4111-8111-111111111042";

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

export async function seedDemoPlanner(userId: string, guestName = "Alex", stable = true) {
  const today = new Date().toISOString().slice(0, 10);
  const idFor = (stableId: string) => (stable ? stableId : newId());
  const tasks = [
    ["21111111-1111-4111-8111-111111111001", "Send the Thursday recap", "work", true],
    ["21111111-1111-4111-8111-111111111002", "Walk without headphones", "selfcare", true],
    ["21111111-1111-4111-8111-111111111003", "Sketch the weekend plan", "goals", true],
    ["21111111-1111-4111-8111-111111111004", "Reply to two kind emails", "life", false],
    ["21111111-1111-4111-8111-111111111005", "Stretch for ten minutes", "selfcare", false],
  ] as const;
  for (const [stableId, title, category, priority] of tasks) {
    await sql(
      `insert into tasks (id, user_id, title, category, is_priority) values ($1,$2,$3,$4,$5)
       on conflict (id) do nothing`,
      [idFor(stableId), userId, title, category, priority],
    );
  }

  const blocks = [
    ["31111111-1111-4111-8111-111111111001", "morning", "Coffee, then the recap"],
    ["31111111-1111-4111-8111-111111111002", "afternoon", "Deep work block"],
    ["31111111-1111-4111-8111-111111111003", "evening", "Club parlor round"],
  ] as const;
  for (const [stableId, slot, title] of blocks) {
    await sql(
      `insert into schedule_blocks (id, user_id, day, slot, title) values ($1,$2,$3,$4,$5)
       on conflict (id) do nothing`,
      [idFor(stableId), userId, today, slot, title],
    );
  }

  for (const [stableId, name] of [
    ["41111111-1111-4111-8111-111111111001", "Drink water"],
    ["41111111-1111-4111-8111-111111111002", "Evening wind-down"],
    ["41111111-1111-4111-8111-111111111003", "One honest check-in"],
  ] as const) {
    await sql(`insert into habits (id, user_id, name) values ($1,$2,$3) on conflict (id) do nothing`, [
      idFor(stableId),
      userId,
      name,
    ]);
  }

  await sql(
    `insert into mood_checkins (id, user_id, day, mood, energy) values ($1,$2,$3,$4,$5)
     on conflict (user_id, day) do nothing`,
    [idFor("51111111-1111-4111-8111-111111111001"), userId, today, "steady", 3],
  );

  await sql(
    `insert into chat_messages (id, user_id, sender, content, vibe) values ($1,$2,$3,$4,$5)
     on conflict (id) do nothing`,
    [
      idFor("61111111-1111-4111-8111-111111111001"),
      userId,
      "soraya",
      `Hey ${guestName}. I saved you a seat. What's on your mind, or what are you in the mood for?`,
      "warm",
    ],
  );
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
    xp: 2400,
    streak: 21,
  });

  const demoId = await insertUser({
    id: DEMO_ID,
    email: "member@soraya.club",
    name: "Alex Rivera",
    role: "member",
    tier: "inner",
    memberNumber: 42,
    xp: 860,
    streak: 6,
  });

  for (const member of SAMPLE_MEMBERS) {
    await insertUser({
      id: member.id,
      email: member.email,
      name: member.name,
      role: "member",
      tier: member.tier,
      memberNumber: member.number,
      xp: member.xp,
      streak: member.streak,
    });
  }

  await sql(`update member_counter set next_number = greatest(next_number, 43) where id = 1`);

  if (demoId) await seedDemoPlanner(demoId);

  for (const [id, email] of [
    ["71111111-1111-4111-8111-111111111001", "hello@northroom.studio"],
    ["71111111-1111-4111-8111-111111111002", "join@lateletter.co"],
    ["71111111-1111-4111-8111-111111111003", "rsvp@goldenhour.club"],
  ] as const) {
    await sql(`insert into waitlist (id, email) values ($1,$2) on conflict (email) do nothing`, [id, email]);
  }
}
