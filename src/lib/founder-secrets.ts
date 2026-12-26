import { createCipheriv, createDecipheriv, randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { ensureDb, sql, sqlOne } from "./db";

const scrypt = promisify(scryptCb);
const KEY_NAMES = ["GEMINI_API_KEY", "ELEVENLABS_API_KEY", "OPENAI_API_KEY", "XAI_API_KEY", "ANTHROPIC_API_KEY", "LEMONSLICE_API_KEY", "DAILY_API_KEY"] as const;
const STORE_KEY = "founder_secrets_wrap_key";

export type FounderSecretName = (typeof KEY_NAMES)[number];

export type FounderSecretStatus = {
  configured: boolean;
  last4: string | null;
  source: "dashboard" | "environment" | null;
};

export function isFounderSecretName(value: string): value is FounderSecretName {
  return KEY_NAMES.includes(value as FounderSecretName);
}

export function founderSecretNames(): FounderSecretName[] {
  return [...KEY_NAMES];
}

const GATEWAY_URL_NAMES: Partial<Record<FounderSecretName, string>> = {
  GEMINI_API_KEY: "GOOGLE_GEMINI_BASE_URL",
  OPENAI_API_KEY: "OPENAI_BASE_URL",
  XAI_API_KEY: "XAI_BASE_URL",
  ANTHROPIC_API_KEY: "ANTHROPIC_BASE_URL",
};

// Netlify fills in these names with gateway keys that the providers themselves refuse.
// Its base URL next to a key is the sign, so that key is not the founder's own.
function ownEnvKey(name: FounderSecretName): string | null {
  const urlName = GATEWAY_URL_NAMES[name];
  if (urlName && process.env[urlName]?.trim()) return null;
  return process.env[name]?.trim() || null;
}

function last4Of(value: string): string {
  return value.slice(-4);
}

async function wrapSecret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET?.trim() || process.env.KENZA_FOUNDER_KEY?.trim();
  if (fromEnv) return fromEnv;
  await ensureDb();
  const existing = await sqlOne<{ value: string }>("select value from app_kv where key = $1", [STORE_KEY]);
  if (existing?.value) return existing.value;
  const generated = randomBytes(32).toString("hex");
  await sql(
    `insert into app_kv (key, value) values ($1, $2)
     on conflict (key) do nothing`,
    [STORE_KEY, generated],
  );
  const stored = await sqlOne<{ value: string }>("select value from app_kv where key = $1", [STORE_KEY]);
  return stored?.value || generated;
}

async function aesKey(): Promise<Buffer> {
  return (await scrypt(await wrapSecret(), "soraya-founder-secrets", 32)) as Buffer;
}

async function encryptSecret(plain: string): Promise<string> {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await aesKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

async function decryptSecret(payload: string): Promise<string | null> {
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", await aesKey(), Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export async function getFounderSecret(name: FounderSecretName): Promise<string | null> {
  await ensureDb();
  const row = await sqlOne<{ ciphertext: string }>("select ciphertext from founder_secrets where name = $1", [name]);
  if (!row?.ciphertext) return null;
  const plain = await decryptSecret(row.ciphertext);
  return plain?.trim() ? plain.trim() : null;
}

export async function resolveSecret(name: FounderSecretName): Promise<string | null> {
  const fromEnv = ownEnvKey(name);
  if (fromEnv) return fromEnv;
  return getFounderSecret(name);
}

export async function founderSecretStatus(name: FounderSecretName): Promise<FounderSecretStatus> {
  const fromEnv = ownEnvKey(name);
  if (fromEnv) {
    return { configured: true, last4: last4Of(fromEnv), source: "environment" };
  }
  await ensureDb();
  const row = await sqlOne<{ last4: string }>("select last4 from founder_secrets where name = $1", [name]);
  if (!row?.last4) return { configured: false, last4: null, source: null };
  return { configured: true, last4: row.last4, source: "dashboard" };
}

export async function saveFounderSecret(name: FounderSecretName, value: string): Promise<FounderSecretStatus> {
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > 512) {
    throw new Error("Paste a complete API key");
  }
  await ensureDb();
  await sql(
    `insert into founder_secrets (name, ciphertext, last4, updated_at)
     values ($1, $2, $3, now())
     on conflict (name) do update set ciphertext = excluded.ciphertext, last4 = excluded.last4, updated_at = now()`,
    [name, await encryptSecret(trimmed), last4Of(trimmed)],
  );
  return founderSecretStatus(name);
}

export async function clearFounderSecret(name: FounderSecretName): Promise<FounderSecretStatus> {
  await ensureDb();
  await sql("delete from founder_secrets where name = $1", [name]);
  return founderSecretStatus(name);
}

export async function allFounderSecretStatus(): Promise<Record<FounderSecretName, FounderSecretStatus>> {
  const entries = await Promise.all(KEY_NAMES.map(async (name) => [name, await founderSecretStatus(name)] as const));
  return Object.fromEntries(entries) as Record<FounderSecretName, FounderSecretStatus>;
}
