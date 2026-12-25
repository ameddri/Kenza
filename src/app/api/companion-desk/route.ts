import { requireMember } from "@/lib/auth";
import {
  createCompanionFile,
  createCompanionTask,
  deleteCompanionFile,
  deleteCompanionTask,
  listCompanionFiles,
  listCompanionTasks,
  loadCompanionFile,
  saveCompanionPreferences,
  updateCompanionTask,
  uploadCompanionFile,
  MAX_UPLOAD_BYTES,
} from "@/lib/companion-desk";
import { saveCompanionWindow } from "@/lib/companion-windows";
import { isLanguageId } from "@/lib/languages";
import { error, json, readJson } from "@/lib/http";
import type { Vibe } from "@/lib/types";
import { NextResponse } from "next/server";

const VIBES = new Set(["warm", "playful", "deep", "hype"]);

function companionIdFrom(request: Request, body?: Record<string, unknown> | null) {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("companionId");
  const fromBody = typeof body?.companionId === "string" ? body.companionId : "";
  return fromQuery || fromBody;
}

export async function GET(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const url = new URL(request.url);
  const companionId = url.searchParams.get("companionId") ?? "";
  const fileId = url.searchParams.get("fileId");
  if (!companionId) return error("Choose a companion window");
  try {
    if (fileId) {
      const file = await loadCompanionFile(user.id, companionId, fileId);
      const asciiName = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "");
      const headers = {
        "content-disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      };
      if (file.data) {
        return new NextResponse(Buffer.from(file.data), {
          status: 200,
          headers: { ...headers, "content-type": file.mime || "application/octet-stream" },
        });
      }
      return new NextResponse(file.content, {
        status: 200,
        headers: { ...headers, "content-type": `${file.mime === "text/markdown" ? "text/markdown" : "text/plain"}; charset=utf-8` },
      });
    }
    const [tasks, files] = await Promise.all([
      listCompanionTasks(user.id, companionId),
      listCompanionFiles(user.id, companionId),
    ]);
    return json({ tasks, files });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not open this companion desk");
  }
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if ((request.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return error("Files can be up to 4 MB", 413);
    try {
      const form = await request.formData();
      const companionId = String(form.get("companionId") ?? "");
      const upload = form.get("file");
      if (!companionId) return error("Choose a companion window");
      if (!(upload instanceof File)) return error("Choose a file to upload");
      const file = await uploadCompanionFile(user.id, companionId, {
        name: upload.name,
        mime: upload.type || "application/octet-stream",
        bytes: new Uint8Array(await upload.arrayBuffer()),
      });
      return json({ file });
    } catch (err) {
      return error(err instanceof Error ? err.message : "Could not upload that file");
    }
  }
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const companionId = companionIdFrom(request, body);
  if (!companionId) return error("Choose a companion window");
  try {
    if (body.kind === "file") {
      const file = await createCompanionFile(user.id, companionId, {
        name: typeof body.name === "string" ? body.name : "Lounge note.txt",
        content: typeof body.content === "string" ? body.content : "",
        mime: typeof body.mime === "string" ? body.mime : "text/plain",
      });
      return json({ file });
    }
    const task = await createCompanionTask(user.id, companionId, typeof body.title === "string" ? body.title : "");
    return json({ task });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not save that");
  }
}

export async function PATCH(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const companionId = companionIdFrom(request, body);
  if (!companionId) return error("Choose a companion window");
  try {
    if (body.kind === "prefs") {
      if (typeof body.language === "string" || typeof body.vibe === "string") {
        const vibe = typeof body.vibe === "string" && VIBES.has(body.vibe) ? (body.vibe as Vibe) : undefined;
        if (user.tier !== "inner" && user.role !== "founder" && vibe && vibe !== "warm") {
          return error("Inner Circle unlocks every mood");
        }
        await saveCompanionWindow(user.id, companionId, {
          language: typeof body.language === "string" && isLanguageId(body.language) ? body.language : undefined,
          vibe,
        });
      }
      const companion = await saveCompanionPreferences(user.id, companionId, {
        nickname: typeof body.nickname === "string" ? body.nickname : undefined,
        voiceEnabled: typeof body.voiceEnabled === "boolean" ? body.voiceEnabled : undefined,
        voiceSpeed: typeof body.voiceSpeed === "number" ? body.voiceSpeed : undefined,
        standingNotes: typeof body.standingNotes === "string" ? body.standingNotes : undefined,
      });
      return json({ companion });
    }
    const taskId = typeof body.taskId === "string" ? body.taskId : "";
    if (!taskId) return error("Choose a task");
    const task = await updateCompanionTask(user.id, companionId, taskId, {
      title: typeof body.title === "string" ? body.title : undefined,
      completed: typeof body.completed === "boolean" ? body.completed : undefined,
    });
    return json({ task });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not update that");
  }
}

export async function DELETE(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  if (!body) return error("Invalid request");
  const companionId = companionIdFrom(request, body);
  if (!companionId) return error("Choose a companion window");
  try {
    if (typeof body.fileId === "string") {
      await deleteCompanionFile(user.id, companionId, body.fileId);
      return json({ ok: true });
    }
    if (typeof body.taskId === "string") {
      await deleteCompanionTask(user.id, companionId, body.taskId);
      return json({ ok: true });
    }
    return error("Choose a task or file");
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not delete that");
  }
}
