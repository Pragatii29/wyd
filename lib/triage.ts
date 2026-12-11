import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Labels contact-form messages sent to the WYD? team. Same categories and rules as the triage agent
// (agents/triage/CLAUDE.md) and the DB check constraint on contact_messages.category.
export const CATEGORIES = ["how_to", "account", "safety", "bug", "feedback", "spam"] as const;

const labelSchema = z.object({ category: z.enum(CATEGORIES), urgent: z.boolean() });
export type Label = z.infer<typeof labelSchema>;

const SYSTEM = `You label one message sent through the contact form of WYD?, a free social app for
18-29 year olds in Indian cities. Members post short plans ("a WYD", like a tweet: "Evening walk at
Cubbon Park, 6pm?"), pick who sees it (everyone, women, men or non-binary only), nearby members get
a live notification, send requests to join, and chat. Profiles are verified by the team. The message
is to the WYD? team, not to another member. Return JSON only: {"category": ..., "urgent": boolean}

category, exactly one:
- how_to: how WYD? works or how to use a feature ("how does WYD work?", "how do I send my WYD only
  to women?", "how do I accept a request?", "can't understand the app").
- account: their OWN account or profile (pending verification, change photo, can't log in,
  delete my account).
- safety: a problem with ANOTHER member or a meetup (rude or abusive texts, harassment, keeps
  messaging after no, fake profile, felt unsafe, user seems under 18).
- bug: something in the app is broken (feed won't load, notifications stopped, chat won't send).
- feedback: ideas, suggestions or praise about WYD?.
- spam: anything that isn't a member asking about using WYD?: ads, scams, links, money offers,
  ANY question about price or cost ("how much does WYD cost?"), food or product orders, job or
  collab pitches, gibberish.
Tie-breaks: another member did something wrong -> safety. Own profile/sign-in -> account.
Broken -> bug, how to use -> how_to. Price/cost/payment -> spam. Not about WYD? -> spam.

urgent: true for every safety message. true for account or bug only if they can't use WYD? at
all right now and are upset. Otherwise false. spam, how_to and feedback are never urgent.`;

const JSON_SCHEMA = {
  type: "object",
  properties: { category: { type: "string", enum: [...CATEGORIES] }, urgent: { type: "boolean" } },
  required: ["category", "urgent"],
};

export function triageReady() {
  return !!process.env.GEMINI_API_KEY && !!process.env.GEMINI_MODEL;
}

// One model call for one message. Returns the label and the tokens it used.
export async function labelMessage(message: string): Promise<{ label: Label; tokens: number }> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL!,
    contents: message,
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: "application/json",
      responseJsonSchema: JSON_SCHEMA,
      temperature: 0,
      abortSignal: AbortSignal.timeout(15000),
    },
  });
  const label = labelSchema.parse(JSON.parse(res.text ?? ""));
  return { label, tokens: res.usageMetadata?.totalTokenCount ?? 0 };
}

// Keyword rules for when Gemini is missing, rate-limited or down, so a message is never left
// unlabelled. Checked in this order; the first match wins.
const RULES: [Label["category"], RegExp][] = [
  ["safety", /\b(rude|abus|harass|threat|creep|stalk|unsafe|scared|fake profile|block(ed)? (him|her|them)|keeps? messag|won'?t stop|under ?18|minor)/],
  ["spam", /(https?:\/\/|www\.|₹|\brs\.?\s?\d|\bcost|\bprice|\bpay(ment)?\b|\bfees?\b|\bsubscription|\bearn\b|\bwin\b|click here|\bcake|\border\b|\bcollab|\bhiring|\bjob\b|\binternship)/],
  ["bug", /\b(bug|broken|crash|error|not (loading|working|sending)|won'?t (load|send|open)|stopped working|glitch)/],
  ["account", /\b(my (account|profile|photo)|pending|verif|log ?in|sign ?in|magic link|delete (my )?account)/],
  ["feedback", /\b(love|great app|suggest|feature request|please add|would be nice|feedback)/],
  ["how_to", /\b(how|what|why|can i|where|help|understand|work)/],
];

export function fallbackLabel(message: string): Label {
  const text = message.toLowerCase();
  const category = RULES.find(([, re]) => re.test(text))?.[0] ?? "spam";
  const blocked = /(can'?t|cannot) (log ?in|sign ?in|use|open)/.test(text) && /(!|asap|urgent|now)/.test(text);
  return { category, urgent: category === "safety" || ((category === "account" || category === "bug") && blocked) };
}

// Gemini first, keyword rules if it fails. `path` says which one was used.
export async function labelWithFallback(message: string): Promise<{ label: Label; tokens: number; path: "ai" | "fallback" }> {
  if (triageReady()) {
    try {
      return { ...(await labelMessage(message)), path: "ai" };
    } catch (err) {
      console.warn("[triage] AI failed, using keyword rules:", err instanceof Error ? err.message : err);
    }
  }
  return { label: fallbackLabel(message), tokens: 0, path: "fallback" };
}
