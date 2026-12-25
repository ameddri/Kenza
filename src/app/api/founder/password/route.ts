import { founderKeyConfigured, requireFounder } from "@/lib/auth";
import { secretsEqual } from "@/lib/crypto";
import { founderPasswordIsSet, founderPasswordMatches, replaceFounderPassword } from "@/lib/founder-password";
import { error, json, readJson } from "@/lib/http";
import { cleanPassword } from "@/lib/validate";
import { NextResponse } from "next/server";

function founderKeyMatches(password: string): boolean {
  const expected = process.env.KENZA_FOUNDER_KEY?.trim() ?? "";
  if (!expected || !password) return false;
  return secretsEqual(password, expected);
}

export async function GET() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  return json({
    passwordSet: await founderPasswordIsSet(),
    envKeyConfigured: founderKeyConfigured(),
  });
}

export async function PUT(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const password = cleanPassword(body.password);
  const confirm = typeof body.confirm === "string" ? body.confirm : "";
  if (!password) return error("Choose a founder password of 8+ characters");
  if (password !== confirm) return error("Those passwords do not match");
  const currentOk = (await founderPasswordMatches(current)) || founderKeyMatches(current);
  if (!currentOk) return error("Current founder password is incorrect", 401);
  await replaceFounderPassword(password);
  return json({ passwordSet: true });
}
