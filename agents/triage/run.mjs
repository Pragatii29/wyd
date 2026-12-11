// Runs the triage agent hands-off and records the run in Supabase (triage_runs).
//   node run.mjs                       → claude -p "Triage every untagged message"
//   node run.mjs --review              → re-checks every label and fixes wrong ones (new messages are
//                                        already auto-labelled on submit, so use this for demos)
//   node run.mjs "your own instruction"
// Shows each tool call live, then logs time, cost, tokens, tools used and the labels it set.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(new URL("../../.env.local", import.meta.url));
const secret = process.env.WYD_SERVER_SECRET;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});
const review = process.argv.includes("--review");
const prompt =
  process.argv.slice(2).find((a) => !a.startsWith("--")) ||
  (review ? "Review the label on every message and fix any that break your rules" : "Triage every untagged message");

const list = async (all) => {
  const { data, error } = await db.rpc("triage_list", { p_secret: secret, p_only_untagged: !all });
  if (error) throw new Error(error.message);
  return data;
};

const before = await list(review);
console.log(`▶ ${before.length} ${review ? "" : "untagged "}message(s). Running: claude -p "${prompt}"\n`);

const startedAt = new Date();
// The Claude Code CLI: CLAUDE_BIN if set, else the default install path, else whatever is on PATH.
const local = `${homedir()}/.local/bin/claude`;
const claudeBin = process.env.CLAUDE_BIN || (existsSync(local) ? local : "claude");
const child = spawn(claudeBin, ["-p", prompt, "--output-format", "stream-json", "--verbose"], {
  // fileURLToPath, not .pathname: the project folder "claudeWYD?" would come out as "claudeWYD%3F".
  cwd: fileURLToPath(new URL(".", import.meta.url)),
  stdio: ["ignore", "pipe", "inherit"],
});
child.on("error", (err) => {
  console.error(`Couldn't start the Claude Code CLI (${claudeBin}): ${err.message}. Install it or set CLAUDE_BIN.`);
  process.exit(1);
});

const tools = [];
let result = null;
for await (const line of createInterface({ input: child.stdout })) {
  let e;
  try {
    e = JSON.parse(line);
  } catch {
    continue;
  }
  if (e.type === "system" && e.subtype === "init") console.log(`  model: ${e.model}`);
  if (e.type === "assistant") {
    for (const c of e.message.content ?? []) {
      if (c.type === "tool_use") {
        const what = c.input?.command ?? JSON.stringify(c.input);
        tools.push(`${c.name}: ${what}`);
        console.log(`  🔧 ${c.name}: ${what.length > 110 ? what.slice(0, 110) + "…" : what}`);
      }
    }
  }
  if (e.type === "result") result = e;
}
await new Promise((r) => child.on("close", r));
if (!result) throw new Error("The agent didn't finish (no result). Is `claude` logged in?");

console.log(`\n${result.result}\n`);

// What did it set? Labels for the rows it was given, and which ones it changed.
const was = new Map(before.map((r) => [r.id, r]));
const after = (await list(true)).filter((r) => was.has(r.id));
const labels = after.map((r) => {
  const old = was.get(r.id);
  const changed = old.category !== null && (old.category !== r.category || old.urgent !== r.urgent);
  return { message: r.message, category: r.category, urgent: r.urgent, ...(changed && { was: { category: old.category, urgent: old.urgent } }) };
});
const changedCount = labels.filter((l) => l.was).length;
const u = result.usage ?? {};
const tokens = (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);

const { error } = await db.rpc("triage_log_run", {
  p_secret: secret,
  p_method: "agent",
  p_duration_ms: result.duration_ms,
  p_tokens: tokens,
  p_cost_usd: result.total_cost_usd,
  p_labelled: labels.filter((l) => l.category).length,
  p_total: before.length,
  p_model: result.modelUsage ? Object.keys(result.modelUsage).join(", ") : null,
  p_tools: tools,
  p_labels: labels,
  p_notes: `${review ? `review · ${changedCount} changed · ` : ""}${result.num_turns} turns${result.is_error ? " · ended with an error" : ""}`,
  p_started_at: startedAt.toISOString(),
});
console.log(error ? `⚠ Couldn't log the run: ${error.message}` : `✓ Logged in Supabase → triage_runs (${(result.duration_ms / 1000).toFixed(1)} s, $${result.total_cost_usd.toFixed(3)}, ${tools.length} tool call(s))`);
