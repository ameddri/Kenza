import { requireMember } from "@/lib/auth";
import { loadCompanionProfile, saveCompanionProfile } from "@/lib/companion-profile";
import { listCompanionWindows, loadCompanionWindow } from "@/lib/companion-windows";
import { NATIONALITIES, SHADES, SHAPES, TONES } from "@/lib/companion-catalog";
import { SIGNATURE_LOOKS } from "@/lib/portrait";
import { error, json, readJson } from "@/lib/http";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const companionId = new URL(request.url).searchParams.get("companionId");
  const companions = await listCompanionWindows(user.id);
  const window = companionId ? await loadCompanionWindow(user.id, companionId) : await loadCompanionWindow(user.id);
  const profile = companionId
    ? {
        name: window.name,
        nationality: window.nationality,
        shape: window.shape,
        shade: window.shade,
        tone: window.tone,
        look: window.look,
      }
    : await loadCompanionProfile(user.id);
  return json({
    profile,
    companionId: window.id,
    companions,
    catalog: {
      nationalities: NATIONALITIES,
      shapes: SHAPES,
      shades: SHADES,
      tones: TONES,
      looks: SIGNATURE_LOOKS,
    },
  });
}

export async function PUT(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  try {
    const profile = await saveCompanionProfile(
      user.id,
      {
        name: typeof body.name === "string" ? body.name : undefined,
        nationality: typeof body.nationality === "string" ? body.nationality : undefined,
        shape: typeof body.shape === "string" ? (body.shape as never) : undefined,
        shade: typeof body.shade === "string" ? (body.shade as never) : undefined,
        tone: typeof body.tone === "string" ? (body.tone as never) : undefined,
        look: typeof body.look === "string" ? (body.look as never) : undefined,
      },
      typeof body.companionId === "string" ? body.companionId : null,
    );
    return json({ profile, companionId: typeof body.companionId === "string" ? body.companionId : null });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not save your companion");
  }
}
