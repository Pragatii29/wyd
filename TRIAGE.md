# Triage: workflow vs agent (Session 3 · "Your first agent")

> **Update, 11 Dec: categories are now built for WYD? itself.** The class exercise below used a
> bakery's labels (`question`, `complaint`, `order`, `spam`, `job`), which don't fit an app where
> members contact the WYD? team. Both the agent (`agents/triage/CLAUDE.md`) and the workflow
> (`lib/triage.ts`) now know what WYD? is and use these labels instead:
>
> | category | meaning | urgent? |
> |---|---|---|
> | `how_to` | how WYD? works or how to use a feature ("how do I send my WYD only to women?") | never |
> | `account` | their own account: pending verification, photo, sign-in, delete | only if locked out and upset |
> | `safety` | a problem with another member: rude texts, harassment, fake profile, unsafe meetup | **always** |
> | `bug` | something in the app is broken | only if they can't use WYD? at all |
> | `feedback` | ideas, suggestions, praise | never |
> | `spam` | ads, scams, links, **price / cost questions**, orders, job pitches, anything not about WYD? | never |
>
> **New messages are labelled automatically** the moment they're sent (`app/actions/contact.ts`,
> Gemini with a keyword fallback), so the inbox never has empty rows. The agent and the
> `/api/triage` workflow are still there for re-labelling and for the class comparison.
>
> Relabel check on all 9 messages: agent 9/9 (16.0 s, $0.39) and workflow 9/9 (24.6 s, 4.3k
> tokens), identical labels. 5 × how_to, 3 × spam (cakes, ₹50,000, "how much does wyd cost?"),
> 1 × safety + urgent ("they are sending me rude texts").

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

## Run log: Supabase → `triage_runs`

Every run is saved as one row: `method` (workflow or agent), `started_at`, `duration_ms`,
`tokens`, `cost_usd` (agent only; Gemini's free tier costs nothing), `labelled` / `total`,
`model`, `tools` (the agent's tool calls), `labels` (what it set for each message) and `notes`.

- **Workflow:** `/api/triage` logs itself after every run.
- **Agent:** start it with the launcher, `cd agents/triage && node run.mjs`. It runs the same
  `claude -p "Triage every untagged message"`, shows each tool call live, then logs the run. A plain
  `claude -p` still works but isn't logged.
- RLS is on with no policies, so nobody can read or write runs through the public API. Rows are
  written through the server-secret function `triage_log_run`.
- The 4 runs above were backfilled from their saved outputs (`notes` says "backfilled").

## Step 4 · Scorecard

| | Right (of 5) | Same twice? | Time | Tokens or cost |
| --- | --- | --- | --- | --- |
| **A · Workflow** | 4 (run 1), 5 (run 2) | No: "eggless cakes" flipped order → question | ~9 s for 9 rows | ~1.7k tokens (free tier) |
| **B · Agent** | 5 (both runs) | Yes: identical labels both runs | ~16–18 s for 9 rows | ~$0.30–0.35 a run (~125k cached input + ~1k output tokens) |
| **B · Agent** | _ | _ | _ | _ |

### Agent results (Claude Code, `claude -p "Triage every untagged message"` from `agents/triage`)

| | Run 1 | Run 2 |
| --- | --- | --- |
| Right (of 5) | 5 | 5 |
| Time | 17.9 s, 3 turns | 15.8 s, 3 turns |
| Cost | $0.353 | $0.299 |

Both runs: eggless cakes → question, late delivery → complaint + urgent, ₹50,000 → spam,
50 cupcakes → order, baker → job. The 4 earlier real questions → question. Only the late delivery
was listed as urgent, and there were no permission denials.

**Tools it used (run 2):** only **Bash**, running the inbox tool:
1. `node inbox.mjs list`, to read the untagged messages;
2. one chained command with `node inbox.mjs set <id> <category> <urgent>` for each of the 9 rows,
   then `node inbox.mjs list` again to check nothing was left untagged.

It used no delete, no email and no other tools. In run 1 it also flagged the eggless-cakes message
as a judgement call between "question" and "order", the same message the workflow flipped on.

**Which one would you ship for this job, and what number decided it?**
For this job, the **workflow**. Cost decided it: about 1.7k tokens on Gemini's free tier against
about $0.30 for each agent run, for a fixed task we can describe step by step. Its one weakness was
consistency (the eggless message flipped), which a sharper label definition in the prompt fixes.
The agent was more accurate and steadier (5/5 twice, and it explained its one judgement call). It
fits when the job is open-ended, but it's slower and costs more on every run.
