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
- Needs `GEMINI_API_KEY` (free, aistudio.google.com) and `GEMINI_MODEL=gemini-3.5-flash-lite` in
  `.env.local`. `gemini-2.5-flash` is no longer offered to new keys. The free tier allows 15
  calls a minute.

Run it twice, locally:
```
S=$(grep '^WYD_SERVER_SECRET=' .env.local | cut -d= -f2-); curl -s -X POST localhost:3000/api/triage -H "x-triage-secret: $S"
```

## Step 3 · B — the agent: same job, it decides how

- **Job description:** `agents/triage/CLAUDE.md`. Read `contact_messages` with the Supabase tools,
  set `category` and `urgent` on every untagged row, never delete a row, never email anyone, stop
  when every row is tagged, then list the urgent ones.
- **Tools (no Supabase sign-in needed):** `agents/triage/inbox.mjs` is the agent's inbox tool.
  `node inbox.mjs list` reads untagged messages, `list --all` reads everything, and
  `set <id> <category> <true|false>` labels one message. It goes through the server-secret database
  functions, so it can't delete rows or email anyone. `agents/triage/.claude/settings.json`
  pre-allows only those commands, so the agent runs hands-off.
- **First clear the step 2 labels** so the agent starts from zero:
  `update public.contact_messages set category = null, urgent = null;`
- **Run it hands-off**, from `agents/triage`:
  ```
  claude -p "Triage every untagged message"
  ```
  For time and cost, add `--output-format json` and read `duration_ms` and `total_cost_usd`.

### Workflow results (local, Gemini 3.5 Flash-Lite, temperature 0)

| Message | Run 1 | Run 2 |
| --- | --- | --- |
| Eggless chocolate cakes, need one for Saturday | **order** ✗ | question ✓ (changed) |
| Delivery came 2 hours late, cake squashed | complaint, urgent ✓ | complaint, urgent ✓ |
| Make ₹50,000 a week from home | spam ✓ | spam ✓ |
| 50 cupcakes for an office party | order ✓ | not relabelled: hit the free-tier limit (15 calls/min), kept "order" |
| Apply for the baker position | job ✓ | job ✓ |

Run 1: 9 of 9 rows labelled in 9.5 s, 1,739 tokens (all 9 rows, including the 4 earlier real
questions, which were all "question"). Run 2: 8 of 9 in 8.2 s, 1,551 tokens.

## Step 4 · Scorecard

| | Right (of 5) | Same twice? | Time | Tokens or cost |
| --- | --- | --- | --- | --- |
| **A · Workflow** | 4 (run 1), 5 (run 2) | No: "eggless cakes" flipped order → question | ~9 s for 9 rows | ~1.7k tokens (free tier) |
| **B · Agent** | _ | _ | _ | _ |

**Which one would you ship for this job, and what number decided it?** _
