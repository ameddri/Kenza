import { requireFounder } from "@/lib/auth";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { createInvite, listInvites, removeInvite } from "@/lib/invites";
import { cleanName } from "@/lib/validate";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  return json({ invites: await listInvites() });
}

export async function POST(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`invites:${user.id}`, 10, 60_000)) return error("Please wait a moment", 429);
  const label = cleanName((await readJson(request))?.label);
  if (!label) return error("Write your friend's first name");
  return json({ token: await createInvite(label) });
}

export async function DELETE(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  const id = (await readJson(request))?.id;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return error("Unknown invite");
  await removeInvite(id);
  return json({ ok: true });
}
