import { requireMember } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { sql, sqlOne } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { cleanDay, cleanText, todayUtc } from "@/lib/validate";
import { NextResponse } from "next/server";

const CATEGORIES = new Set(["work", "life", "selfcare", "goals"]);
const SLOTS = new Set(["morning", "afternoon", "evening"]);
const MOODS = new Set(["low", "steady", "bright", "electric"]);

async function plannerState(userId: string, day: string) {
  const tasks = await sql<{
    id: string;
    title: string;
    category: string;
    is_priority: boolean;
    completed: boolean;
  }>("select id, title, category, is_priority, completed from tasks where user_id = $1 order by created_at asc", [
    userId,
  ]);
  const schedule = await sql<{
    id: string;
    day: string;
    slot: string;
    title: string;
    completed: boolean;
  }>(
    "select id, day::text as day, slot, title, completed from schedule_blocks where user_id = $1 and day = $2 order by created_at asc",
    [userId, day],
  );
  const habits = await sql<{ id: string; name: string }>(
    "select id, name from habits where user_id = $1 order by created_at asc",
    [userId],
  );
  const logs = await sql<{ habit_id: string }>("select habit_id from habit_logs where user_id = $1 and day = $2", [
    userId,
    day,
  ]);
  const done = new Set(logs.map((l) => l.habit_id));
  const habitCards = [];
  for (const habit of habits) {
    const streakRow = await sqlOne<{ n: string }>(
      `select count(*)::text as n from habit_logs where habit_id = $1`,
      [habit.id],
    );
    habitCards.push({
      id: habit.id,
      name: habit.name,
      doneToday: done.has(habit.id),
      streak: Number(streakRow?.n ?? 0),
    });
  }
  const mood = await sqlOne<{ mood: string; energy: number }>(
    "select mood, energy from mood_checkins where user_id = $1 and day = $2",
    [userId, day],
  );
  return {
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      isPriority: t.is_priority,
      completed: t.completed,
    })),
    schedule,
    habits: habitCards,
    mood,
  };
}

export async function GET(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const day = cleanDay(new URL(request.url).searchParams.get("day")) ?? todayUtc();
  return json(await plannerState(user.id, day));
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const day = cleanDay(body.day) ?? todayUtc();
  const action = typeof body.action === "string" ? body.action : "";

  if (action === "add-task") {
    const title = cleanText(body.title, 120);
    const category = typeof body.category === "string" && CATEGORIES.has(body.category) ? body.category : "life";
    if (!title) return error("Name the task");
    const count = await sqlOne<{ n: string }>(
      "select count(*)::text as n from tasks where user_id = $1 and is_priority = true and completed = false",
      [user.id],
    );
    const wantPriority = Boolean(body.isPriority) && Number(count?.n ?? 0) < 3;
    await sql(
      `insert into tasks (id, user_id, title, category, is_priority) values ($1,$2,$3,$4,$5)`,
      [newId(), user.id, title, category, wantPriority],
    );
  } else if (action === "toggle-task") {
    const id = typeof body.id === "string" ? body.id : "";
    await sql("update tasks set completed = not completed where id = $1 and user_id = $2", [id, user.id]);
  } else if (action === "edit-task") {
    const id = typeof body.id === "string" ? body.id : "";
    const title = cleanText(body.title, 120);
    if (!title) return error("Name the task");
    await sql("update tasks set title = $1 where id = $2 and user_id = $3", [title, id, user.id]);
  } else if (action === "delete-task") {
    const id = typeof body.id === "string" ? body.id : "";
    await sql("delete from tasks where id = $1 and user_id = $2", [id, user.id]);
  } else if (action === "priority-task") {
    const id = typeof body.id === "string" ? body.id : "";
    const current = await sqlOne<{ is_priority: boolean }>(
      "select is_priority from tasks where id = $1 and user_id = $2",
      [id, user.id],
    );
    if (!current) return error("Task not found", 404);
    if (!current.is_priority) {
      const count = await sqlOne<{ n: string }>(
        "select count(*)::text as n from tasks where user_id = $1 and is_priority = true and completed = false",
        [user.id],
      );
      if (Number(count?.n ?? 0) >= 3) return error("Three priorities is the ritual");
    }
    await sql("update tasks set is_priority = not is_priority where id = $1 and user_id = $2", [id, user.id]);
  } else if (action === "add-block") {
    const title = cleanText(body.title, 120);
    const slot = typeof body.slot === "string" && SLOTS.has(body.slot) ? body.slot : null;
    if (!title || !slot) return error("Add a title and a time of day");
    await sql(
      `insert into schedule_blocks (id, user_id, day, slot, title) values ($1,$2,$3,$4,$5)`,
      [newId(), user.id, day, slot, title],
    );
  } else if (action === "toggle-block") {
    const id = typeof body.id === "string" ? body.id : "";
    await sql("update schedule_blocks set completed = not completed where id = $1 and user_id = $2", [id, user.id]);
  } else if (action === "delete-block") {
    const id = typeof body.id === "string" ? body.id : "";
    await sql("delete from schedule_blocks where id = $1 and user_id = $2", [id, user.id]);
  } else if (action === "add-habit") {
    const name = cleanText(body.name, 60);
    if (!name) return error("Name the habit");
    await sql("insert into habits (id, user_id, name) values ($1,$2,$3)", [newId(), user.id, name]);
  } else if (action === "toggle-habit") {
    const id = typeof body.id === "string" ? body.id : "";
    const habit = await sqlOne("select id from habits where id = $1 and user_id = $2", [id, user.id]);
    if (!habit) return error("Habit not found", 404);
    const existing = await sqlOne("select id from habit_logs where habit_id = $1 and day = $2", [id, day]);
    if (existing) await sql("delete from habit_logs where habit_id = $1 and day = $2", [id, day]);
    else await sql("insert into habit_logs (id, habit_id, user_id, day) values ($1,$2,$3,$4)", [newId(), id, user.id, day]);
  } else if (action === "mood") {
    const mood = typeof body.mood === "string" && MOODS.has(body.mood) ? body.mood : null;
    const energy = Number(body.energy);
    if (!mood || !Number.isInteger(energy) || energy < 1 || energy > 5) return error("Choose a mood and energy");
    await sql(
      `insert into mood_checkins (id, user_id, day, mood, energy) values ($1,$2,$3,$4,$5)
       on conflict (user_id, day) do update set mood = excluded.mood, energy = excluded.energy`,
      [newId(), user.id, day, mood, energy],
    );
    await sql("update users set last_mood_date = $1 where id = $2", [day, user.id]);
  } else if (action === "apply-plan") {
    const priorities = Array.isArray(body.priorities) ? body.priorities.map(String).slice(0, 3) : [];
    const morning = Array.isArray(body.morning) ? body.morning.map(String).slice(0, 4) : [];
    const afternoon = Array.isArray(body.afternoon) ? body.afternoon.map(String).slice(0, 4) : [];
    const evening = Array.isArray(body.evening) ? body.evening.map(String).slice(0, 4) : [];
    for (const title of priorities) {
      const clean = cleanText(title, 120);
      if (!clean) continue;
      await sql(
        `insert into tasks (id, user_id, title, category, is_priority) values ($1,$2,$3,'goals',true)`,
        [newId(), user.id, clean],
      );
    }
    for (const [slot, items] of [
      ["morning", morning],
      ["afternoon", afternoon],
      ["evening", evening],
    ] as const) {
      for (const title of items) {
        const clean = cleanText(title, 120);
        if (!clean) continue;
        await sql(
          `insert into schedule_blocks (id, user_id, day, slot, title) values ($1,$2,$3,$4,$5)`,
          [newId(), user.id, day, slot, clean],
        );
      }
    }
  } else {
    return error("Unknown action");
  }

  return json(await plannerState(user.id, day));
}
