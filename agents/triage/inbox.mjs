// The triage agent's tools (no Supabase sign-in needed). Reads and labels contact messages through
// the server-secret database functions triage_list / triage_set; it cannot delete or email.
//   node inbox.mjs list                       → untagged messages as JSON
//   node inbox.mjs list --all                 → every message with its labels
//   node inbox.mjs set <id> <category> <urgent:true|false>
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(new URL("../../.env.local", import.meta.url));
const secret = process.env.WYD_SERVER_SECRET;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});
const CATEGORIES = ["how_to", "account", "safety", "bug", "feedback", "spam"]; // same as the DB check constraint
const [cmd, ...args] = process.argv.slice(2);

if (cmd === "list") {
  const { data, error } = await db.rpc("triage_list", { p_secret: secret, p_only_untagged: !args.includes("--all") });
  if (error) throw new Error(error.message);
  console.log(JSON.stringify(data.map(({ id, message, category, urgent }) => ({ id, message, category, urgent })), null, 2));
} else if (cmd === "set") {
  const [id, category, urgent] = args;
  if (!id || !CATEGORIES.includes(category) || !["true", "false"].includes(urgent)) {
    console.error(`Usage: node inbox.mjs set <id> <${CATEGORIES.join("|")}> <true|false>`);
    process.exit(1);
  }
  const { error } = await db.rpc("triage_set", { p_secret: secret, p_id: id, p_category: category, p_urgent: urgent === "true" });
  if (error) throw new Error(error.message);
  console.log(`ok ${id} → ${category}${urgent === "true" ? " (urgent)" : ""}`);
} else {
  console.error("Commands: list [--all] | set <id> <category> <true|false>");
  process.exit(1);
}
