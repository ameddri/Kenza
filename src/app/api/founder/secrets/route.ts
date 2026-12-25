import { requireFounder } from "@/lib/auth";
import {
  allFounderSecretStatus,
  clearFounderSecret,
  isFounderSecretName,
  saveFounderSecret,
} from "@/lib/founder-secrets";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  return json({ secrets: await allFounderSecretStatus() });
}

export async function PUT(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`founder-secrets:${user.id}`, 20, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const value = typeof body?.value === "string" ? body.value : "";
  if (!isFounderSecretName(name)) return error("Unknown key");
  try {
    const status = await saveFounderSecret(name, value);
    return json({ name, ...status });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not save that key");
  }
}

export async function DELETE(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`founder-secrets:${user.id}`, 20, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!isFounderSecretName(name)) return error("Unknown key");
  const status = await clearFounderSecret(name);
  return json({ name, ...status });
}
