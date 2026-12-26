import { requireMember } from "@/lib/auth";
import { generateDayPlan } from "@/lib/ai";
import { loadTasks } from "@/lib/club";
import { aiProvider } from "@/lib/integrations";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { spendDaily } from "@/lib/usage";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if (user.tier !== "inner" && user.role !== "founder") {
    return error("Plan My Day is an Inner Circle ritual", 403);
  }
  if (!rateLimit(`plan:${user.id}`, 10, 60_000)) return error("Give the day a moment", 429);
  const body = await readJson(request);
  const brainDump = typeof body?.brainDump === "string" ? body.brainDump.slice(0, 2000) : "";
  if (!(await spendDaily(user, "plan"))) return error("That's all the day plans for today. Try again tomorrow.", 429);
  const tasks = await loadTasks(user.id);
  const plan = await generateDayPlan({
    name: user.name,
    brainDump,
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category as "work" | "life" | "selfcare" | "goals",
      isPriority: t.isPriority,
      completed: t.completed,
    })),
  });
  return json({ ...plan, sharesWithCompanionModel: Boolean(await aiProvider()) });
}
