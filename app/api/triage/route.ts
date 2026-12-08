import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { isAdmin } from "@/lib/admin";
import { labelMessage, triageReady } from "@/lib/triage";

// POST /api/triage — the workflow: read contact messages, make one model call per message, write
// category + urgent back. ?scope=untagged labels only empty rows; the default relabels every row so
// a second run shows which labels changed. Allowed for the admin (passcode cookie) or with the
// x-triage-secret header set to WYD_SERVER_SECRET.
export async function POST(req: NextRequest) {
  const secret = process.env.WYD_SERVER_SECRET;
  const viaHeader = !!secret && req.headers.get("x-triage-secret") === secret;
  if (!viaHeader && !(await isAdmin())) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  if (!secret) return NextResponse.json({ error: "WYD_SERVER_SECRET is not set." }, { status: 500 });
  if (!triageReady()) return NextResponse.json({ error: "Add GEMINI_API_KEY to run the triage workflow." }, { status: 500 });

  const db = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const onlyUntagged = req.nextUrl.searchParams.get("scope") === "untagged";
  const { data: rows, error } = await db.rpc("triage_list", { p_secret: secret, p_only_untagged: onlyUntagged });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const started = Date.now();
  let tokens = 0;
  const results = [];
  for (const row of rows ?? []) {
    try {
      const { label, tokens: used } = await labelMessage(row.message);
      tokens += used;
      const { error: saveError } = await db.rpc("triage_set", {
        p_secret: secret,
        p_id: row.id,
        p_category: label.category,
        p_urgent: label.urgent,
      });
      if (saveError) throw new Error(saveError.message);
      const changed = row.category !== null && (row.category !== label.category || row.urgent !== label.urgent);
      results.push({ message: row.message, ...label, previous: row.category === null ? null : { category: row.category, urgent: row.urgent }, changed });
    } catch (err) {
      results.push({ message: row.message, error: err instanceof Error ? err.message : String(err) });
    }
  }
  const summary = { labelled: results.filter((r) => !("error" in r)).length, total: results.length, ms: Date.now() - started, tokens };
  console.log("[triage]", JSON.stringify(summary));
  return NextResponse.json({ ...summary, results });
}
