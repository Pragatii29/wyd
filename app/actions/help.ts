"use server";

import { z } from "zod";
import { answerHelp, helpbotReady, type HelpSource, type HelpTurn } from "@/lib/helpbot";

const input = z.object({
  question: z.string().trim().min(1).max(500),
  history: z.array(z.object({ role: z.enum(["user", "bot"]), text: z.string().max(2000) })).max(20),
});

export type HelpReply = { ok: true; answer: string; sources: HelpSource[] } | { ok: false; error: string };

// Public: anyone (signed in or not) can ask the help bot.
export async function askHelp(question: string, history: HelpTurn[]): Promise<HelpReply> {
  const parsed = input.safeParse({ question, history });
  if (!parsed.success) return { ok: false, error: "Ask a question in 500 characters or less." };
  if (!helpbotReady()) return { ok: false, error: "The help assistant isn't set up yet. Try the contact form at /contact." };
  try {
    const res = await answerHelp(parsed.data.question, parsed.data.history);
    return { ok: true, answer: res.answer, sources: res.sources };
  } catch (err) {
    console.error("[helpbot] failed", err);
    return { ok: false, error: "The assistant couldn't answer right now. Try again, or use the contact form." };
  }
}
