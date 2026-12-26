import { requireFounder } from "@/lib/auth";
import { geminiChat, geminiConnection } from "@/lib/gemini";
import { error, json, rateLimit } from "@/lib/http";
import { languagePromptRule } from "@/lib/languages";
import { NextResponse } from "next/server";

export async function POST() {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`ai-test:${user.id}`, 10, 60_000)) return error("Please wait a moment", 429);
  const connection = await geminiConnection();
  if (!connection) return error("No AI is connected. Paste a Gemini key above and save it.", 503);
  try {
    const reply = await geminiChat(`You are Soraya. One short sentence. ${languagePromptRule("ary")}`, [
      { role: "user", content: "لاباس؟ شنو كتعجبك فالمغرب؟" },
    ]);
    return json({ reply, via: connection.via });
  } catch (err) {
    return error(`Not working (${connection.via}): ${err instanceof Error ? err.message : "unknown error"}`, 502);
  }
}
