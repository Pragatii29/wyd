"use server";

import { after } from "next/server";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { labelWithFallback } from "@/lib/triage";
import { emailReady, sendMail } from "@/lib/email";

const schema = z.object({
  name: z.string().trim().min(1, "Add your name").max(80),
  email: z.email("Enter a valid email address").trim().max(200),
  message: z.string().trim().min(1, "Write your question").max(2000, "Keep it under 2000 characters"),
  // Honeypot: real people never see or fill this field.
  website: z.string().max(0).optional(),
});

export type ContactResult =
  | { ok: true; emailed: boolean }
  | { ok: false; errors: Partial<Record<"name" | "email" | "message" | "form", string>> };

// Saves the message (RLS: insert-only), then emails the owner and sends the person an auto-reply.
// The row is saved even if email isn't set up or fails, so no question is ever lost.
export async function submitContact(input: { name: string; email: string; message: string; website?: string }): Promise<ContactResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    if (errors.website) return { ok: true, emailed: false }; // bot: pretend it worked, save nothing
    return { ok: false, errors };
  }
  const { name, email, message } = parsed.data;

  const supabase = await createClient();
  // The id is made here because the public can insert but not read back (RLS), and the label
  // step below needs it.
  const id = crypto.randomUUID();
  const { error } = await supabase.from("contact_messages").insert({ id, name, email, message });
  if (error) return { ok: false, errors: { form: "We couldn't send your message. Please try again." } };

  // Label it (category + urgent) right after the response is sent, so the inbox is never left
  // with untagged rows and the person doesn't wait for the AI.
  after(() => autoLabel(id, message));

  if (!emailReady()) return { ok: true, emailed: false };
  const owner = process.env.CONTACT_OWNER_EMAIL?.trim() || process.env.GMAIL_USER!.trim();
  // Sent separately, so one failing (e.g. a mistyped address) never stops the other, and each
  // outcome is logged (without addresses) for checking in Vercel → Logs.
  const [alert, reply] = await Promise.allSettled([
    sendMail(
      owner,
      `New WYD? question from ${name}`,
      `${name} <${email}> sent a question through the WYD? contact form:\n\n${message}\n\nReply to this email to answer them.`,
      email,
    ),
    sendMail(
      email,
      "We got your message — WYD?",
      `Hi ${name.split(" ")[0]},\n\nThanks for reaching out to WYD?. We've received your question and will get back to you soon.\n\nYour message:\n"${message}"\n\n— The WYD? team`,
    ),
  ]);
  const outcome = (r: PromiseSettledResult<{ accepted: unknown[]; rejected: unknown[]; response: string }>) =>
    r.status === "fulfilled"
      ? `sent (accepted ${r.value.accepted.length}, rejected ${r.value.rejected.length}: ${r.value.response})`
      : `failed: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`;
  console.log(`contact emails · owner alert ${outcome(alert)} · auto-reply ${outcome(reply)}`);
  return { ok: true, emailed: reply.status === "fulfilled" };
}

async function autoLabel(id: string, message: string) {
  const secret = process.env.WYD_SERVER_SECRET;
  if (!secret) return console.warn("[triage] WYD_SERVER_SECRET is not set; message left untagged");
  const started = Date.now();
  const { label, tokens, path } = await labelWithFallback(message);
  const db = createPlainClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await db.rpc("triage_set", { p_secret: secret, p_id: id, p_category: label.category, p_urgent: label.urgent });
  if (error) return console.warn("[triage] could not save label:", error.message);
  console.log(`[triage] new message → ${label.category}${label.urgent ? " (urgent)" : ""} via ${path}`);
  await db.rpc("triage_log_run", {
    p_secret: secret,
    p_method: "workflow",
    p_duration_ms: Date.now() - started,
    p_tokens: tokens,
    p_cost_usd: null,
    p_labelled: 1,
    p_total: 1,
    p_model: path === "ai" ? (process.env.GEMINI_MODEL ?? null) : "keyword rules",
    p_tools: [],
    p_labels: [{ message, ...label }],
    p_notes: `auto-labelled on submit (${path})`,
    p_started_at: new Date(started).toISOString(),
  });
}
