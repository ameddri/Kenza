import { requireFounder } from "@/lib/auth";
import { geminiAnswer, geminiConnection } from "@/lib/gemini";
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
    const { text: reply, via } = await geminiAnswer(`You are Soraya. One short sentence. ${languagePromptRule("ary")}`, [
      { role: "user", content: "لاباس؟ شنو كتعجبك فالمغرب؟" },
    ]);
    return json({ reply, via });
  } catch (err) {
    return error(err instanceof Error ? err.message : "The brain test failed", 502);
  }
}
