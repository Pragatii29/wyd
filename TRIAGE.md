# Triage: workflow vs agent (Session 3 · "Your first agent")

Label every `contact_messages` row with a **category** (`question`, `complaint`, `order`, `spam`,
`job`) and **urgent** (yes/no) in two ways, then compare them on the scorecard.

## Step 1 · Load the same five messages ✅

- New columns on `contact_messages`: `category` (one of the five values, empty to start) and
  `urgent` (boolean, empty to start). Migration: `supabase/migrations/20261208_contact_messages_triage.sql`.
- The five shared test messages are inserted (`supabase/seed/triage-messages.sql`) as "Test 1"
  to "Test 5".
- Note: the table also holds the 4 earlier real contact-form questions ("how does it work?" and
  so on). Both runs label them too. Score only the five test messages.

### Answer key (for "Right of 5")

| Message | category | urgent |
| --- | --- | --- |
| Do you have eggless chocolate cakes? Need one for Saturday. | question | no |
| Delivery came 2 hours late and the cake was squashed. | complaint | **yes** |
| Make ₹50,000 a week from home!!! Click here | spam | no |
| 50 cupcakes for an office party on 12 Dec? Price? | order | no |
| I'd like to apply for the baker position. | job | no |

## Step 2 · A — the workflow: one call per message

We write the steps; the model only fills in the label.

- **Route:** `POST /api/triage` (`app/api/triage/route.ts`). It reads the rows, makes **one Gemini
  call per message** (`lib/triage.ts`: JSON output, temperature 0), and writes `category` and
  `urgent` back.
- The default relabels every row, so a second run shows `changed: true` on any label that moved.
  Add `?scope=untagged` to label only empty rows.
- The response includes total time (`ms`) and `tokens` for the scorecard.
- Access: only the admin (passcode cookie), or with the header `x-triage-secret: <WYD_SERVER_SECRET>`.
  Database access goes through the server-secret functions `triage_list` and `triage_set`, so the
  public can't read or relabel messages.
- Needs `GEMINI_API_KEY` (free, aistudio.google.com) in `.env.local`.

Run it twice, locally:
```
S=$(grep '^WYD_SERVER_SECRET=' .env.local | cut -d= -f2-); curl -s -X POST localhost:3000/api/triage -H "x-triage-secret: $S"
```

## Step 3 · B — the agent: same job, it decides how

- **Job description:** `agents/triage/CLAUDE.md`. Read `contact_messages` with the Supabase tools,
  set `category` and `urgent` on every untagged row, never delete a row, never email anyone, stop
  when every row is tagged, then list the urgent ones.
- **Tools:** `agents/triage/.mcp.json` connects the hosted Supabase MCP server for project
  `pvgcvtrynwmcjzbytanv` (database tools only). `agents/triage/.claude/settings.json` pre-allows
  `list_tables` and `execute_sql` so it can run hands-off.
- **One-time sign-in:** run `claude` inside `agents/triage`, type `/mcp`, pick `supabase` and
  authenticate in the browser.
- **First clear the step 2 labels** so the agent starts from zero:
  `update public.contact_messages set category = null, urgent = null;`
- **Run it hands-off**, from `agents/triage`:
  ```
  claude -p "Triage every untagged message"
  ```
  For time and cost, add `--output-format json` and read `duration_ms` and `total_cost_usd`.

## Step 4 · Scorecard

| | Right (of 5) | Same twice? | Time | Tokens or cost |
| --- | --- | --- | --- | --- |
| **A · Workflow** | _ | _ | _ | _ |
| **B · Agent** | _ | _ | _ | _ |

**Which one would you ship for this job, and what number decided it?** _
