import { requireMember } from "@/lib/auth";
import {
  createCompanionWindow,
  listCompanionWindows,
  switchCompanionWindow,
} from "@/lib/companion-windows";
import { error, json, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const companions = await listCompanionWindows(user.id);
  return json({
    companions,
    activeId: companions.find((item) => item.active)?.id ?? companions[0]?.id ?? null,
  });
}

export async function POST() {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  try {
    const companion = await createCompanionWindow(user.id);
    const companions = await listCompanionWindows(user.id);
    return json({ companion, companions, activeId: companion.id });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not open a new window");
  }
}

export async function PATCH(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return error("Choose a companion window");
  try {
    const companion = await switchCompanionWindow(user.id, id);
    const companions = await listCompanionWindows(user.id);
    return json({ companion, companions, activeId: companion.id });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not switch windows");
  }
}
