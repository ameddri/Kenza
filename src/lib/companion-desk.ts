import { newId } from "./crypto";
import { sql, sqlOne } from "./db";
import { loadCompanionWindow } from "./companion-windows";

export type CompanionTask = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};

export type CompanionFile = {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: string;
};

/** Upload limits. Kept under common serverless request caps (about 4.5 MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_STORAGE_BYTES = 100 * 1024 * 1024;

/**
 * File types members can upload. Anything that a browser could run (HTML, SVG, scripts)
 * is refused, and downloads are always served as attachments with nosniff.
 */
export const UPLOAD_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "text/markdown": ".md",
  "text/csv": ".csv",
  "application/json": ".json",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "audio/mpeg": ".mp3",
  "audio/mp4": ".m4a",
  "audio/x-m4a": ".m4a",
};

function safeFileName(name: string, mime: string): string {
  const base = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  const ext = UPLOAD_TYPES[mime] ?? "";
  if (!base) return `Upload${ext}`;
  return base;
}

export type DeskAction =
  | { kind: "task"; title: string }
  | { kind: "file"; name: string; content: string };

const MAX_FILE_CHARS = 80_000;

function cleanTitle(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 180);
}

export function detectDeskAction(message: string): DeskAction | null {
  const text = message.replace(/\s+/g, " ").trim();
  const task = text.match(
    /^(?:please\s+)?(?:add|create|make)\s+(?:a\s+)?(?:task|reminder|todo)(?:\s+(?:to|for|called|named))?\s*[:\-]?\s*(.+)$/i,
  ) ?? text.match(/^(?:please\s+)?remind me to\s+(.+)$/i)
    ?? text.match(/^(?:please\s+)?plan(?:\s+my)?\s+(.+)$/i);
  if (task?.[1]) {
    const title = cleanTitle(task[1].replace(/[.?!]+$/, ""));
    if (title) return { kind: "task", title: /^plan\b/i.test(text) ? `Plan: ${title}` : title };
  }

  const file = text.match(
    /^(?:please\s+)?save\s+(?:this\s+)?(?:as\s+)?(?:a\s+)?(?:file|note)(?:\s+(?:called|named|titled))?\s*[:\-]?\s*(.*)$/i,
  );
  if (file) {
    const rest = file[1]?.trim() ?? "";
    const named = rest.match(/^([^:]{1,80}):\s*(.+)$/);
    const content = cleanTitle(named?.[2] || rest || text);
    const name = cleanTitle(named?.[1] || (content.slice(0, 42) || "Lounge note"));
    if (content) return { kind: "file", name: name.endsWith(".txt") ? name : `${name}.txt`, content };
  }
  return null;
}

async function ownedCompanion(userId: string, companionId: string) {
  return loadCompanionWindow(userId, companionId);
}

export async function listCompanionTasks(userId: string, companionId: string): Promise<CompanionTask[]> {
  await ownedCompanion(userId, companionId);
  const rows = await sql<{ id: string; title: string; completed: boolean; created_at: string }>(
    `select id, title, completed, created_at from companion_tasks
     where user_id = $1 and companion_id = $2
     order by created_at asc`,
    [userId, companionId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    completed: Boolean(row.completed),
    createdAt: String(row.created_at),
  }));
}

export async function createCompanionTask(userId: string, companionId: string, title: string): Promise<CompanionTask> {
  await ownedCompanion(userId, companionId);
  const clean = cleanTitle(title);
  if (!clean) throw new Error("Write a task first");
  const id = newId();
  await sql(
    `insert into companion_tasks (id, user_id, companion_id, title) values ($1,$2,$3,$4)`,
    [id, userId, companionId, clean],
  );
  return { id, title: clean, completed: false, createdAt: new Date().toISOString() };
}

export async function updateCompanionTask(
  userId: string,
  companionId: string,
  taskId: string,
  patch: { title?: string; completed?: boolean },
): Promise<CompanionTask> {
  await ownedCompanion(userId, companionId);
  const current = await sqlOne<{ id: string; title: string; completed: boolean; created_at: string }>(
    `select id, title, completed, created_at from companion_tasks
     where id = $1 and user_id = $2 and companion_id = $3`,
    [taskId, userId, companionId],
  );
  if (!current) throw new Error("That task is not in this window");
  const title = patch.title !== undefined ? cleanTitle(patch.title) : current.title;
  if (!title) throw new Error("Write a task first");
  const completed = patch.completed ?? Boolean(current.completed);
  await sql(
    `update companion_tasks set title = $1, completed = $2
     where id = $3 and user_id = $4 and companion_id = $5`,
    [title, completed, taskId, userId, companionId],
  );
  return { id: taskId, title, completed, createdAt: String(current.created_at) };
}

export async function deleteCompanionTask(userId: string, companionId: string, taskId: string) {
  await ownedCompanion(userId, companionId);
  await sql(
    `delete from companion_tasks where id = $1 and user_id = $2 and companion_id = $3`,
    [taskId, userId, companionId],
  );
}

export async function listCompanionFiles(userId: string, companionId: string): Promise<CompanionFile[]> {
  await ownedCompanion(userId, companionId);
  const rows = await sql<{ id: string; name: string; mime: string; size: number; created_at: string }>(
    `select id, name, mime, size, created_at from companion_files
     where user_id = $1 and companion_id = $2
     order by created_at desc`,
    [userId, companionId],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    mime: row.mime,
    size: Number(row.size ?? 0),
    createdAt: String(row.created_at),
  }));
}

/** Stores an uploaded file (binary) for a companion window. */
export async function uploadCompanionFile(
  userId: string,
  companionId: string,
  input: { name: string; mime: string; bytes: Uint8Array },
): Promise<CompanionFile> {
  await ownedCompanion(userId, companionId);
  const mime = input.mime.toLowerCase().split(";")[0].trim();
  if (!UPLOAD_TYPES[mime]) throw new Error("That file type isn't supported. Try a photo, PDF, document or text file.");
  if (!input.bytes.byteLength) throw new Error("That file is empty");
  if (input.bytes.byteLength > MAX_UPLOAD_BYTES) throw new Error("Files can be up to 4 MB");
  const used = await sqlOne<{ n: string }>(
    "select coalesce(sum(size), 0)::text as n from companion_files where user_id = $1",
    [userId],
  );
  if (Number(used?.n ?? 0) + input.bytes.byteLength > MAX_STORAGE_BYTES) {
    throw new Error("Your file space is full (100 MB). Delete a few files to make room.");
  }
  const id = newId();
  const name = safeFileName(input.name, mime);
  await sql(
    `insert into companion_files (id, user_id, companion_id, name, mime, content, data, size)
     values ($1,$2,$3,$4,$5,'',$6,$7)`,
    [id, userId, companionId, name, mime, Buffer.from(input.bytes), input.bytes.byteLength],
  );
  return { id, name, mime, size: input.bytes.byteLength, createdAt: new Date().toISOString() };
}

export async function createCompanionFile(
  userId: string,
  companionId: string,
  input: { name: string; content: string; mime?: string },
): Promise<CompanionFile> {
  await ownedCompanion(userId, companionId);
  const name = cleanTitle(input.name) || "Lounge note.txt";
  const content = input.content.slice(0, MAX_FILE_CHARS);
  if (!content.trim()) throw new Error("Write or upload a note first");
  // Notes are always plain text, whatever the caller claims.
  const mime = input.mime === "text/markdown" ? "text/markdown" : "text/plain";
  const id = newId();
  const size = Buffer.byteLength(content, "utf8");
  await sql(
    `insert into companion_files (id, user_id, companion_id, name, mime, content, size)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, userId, companionId, name, mime, content, size],
  );
  return { id, name, mime, size, createdAt: new Date().toISOString() };
}

export async function loadCompanionFile(userId: string, companionId: string, fileId: string) {
  await ownedCompanion(userId, companionId);
  const row = await sqlOne<{ id: string; name: string; mime: string; content: string; data: Uint8Array | null }>(
    `select id, name, mime, content, data from companion_files
     where id = $1 and user_id = $2 and companion_id = $3`,
    [fileId, userId, companionId],
  );
  if (!row) throw new Error("That file is not in this window");
  return row;
}

export async function deleteCompanionFile(userId: string, companionId: string, fileId: string) {
  await ownedCompanion(userId, companionId);
  await sql(
    `delete from companion_files where id = $1 and user_id = $2 and companion_id = $3`,
    [fileId, userId, companionId],
  );
}

export async function saveCompanionPreferences(
  userId: string,
  companionId: string,
  input: {
    nickname?: string;
    voiceEnabled?: boolean;
    voiceSpeed?: number;
    standingNotes?: string;
    language?: string;
    vibe?: string;
  },
) {
  const current = await ownedCompanion(userId, companionId);
  const nickname = input.nickname !== undefined ? cleanTitle(input.nickname).slice(0, 40) : current.nickname;
  const voiceEnabled = input.voiceEnabled ?? current.voiceEnabled;
  const voiceSpeed = Math.min(1.4, Math.max(0.7, input.voiceSpeed ?? current.voiceSpeed));
  const standingNotes = (input.standingNotes ?? current.standingNotes).slice(0, 1000);
  await sql(
    `update companions
     set nickname = $1, voice_enabled = $2, voice_speed = $3, standing_notes = $4, updated_at = now()
     where id = $5 and user_id = $6`,
    [nickname, voiceEnabled, voiceSpeed, standingNotes, companionId, userId],
  );
  return loadCompanionWindow(userId, companionId);
}
