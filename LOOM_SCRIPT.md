# Loom script: WYD? contact-triage agent (aim for 6:30, hard limit 7:00)

> **Out of date (11 Dec):** this version uses the old bakery labels. Use **LOOM_EASY_GUIDE.md**,
> which has the WYD? labels (how_to, account, safety, bug, feedback, spam), auto-labelling on
> submit and the agent's `--review` mode.

**The agent:** a Claude Code agent that reads every new message sent through the WYD? contact form,
labels it (`question`, `complaint`, `order`, `spam`, `job`, plus urgent yes/no) in Supabase, and
lists what needs a fast reply. Speak in the first person. Lines in *italics* are what you say;
**[brackets]** are what's on screen.

---

## Before you hit record (10 minutes of prep, this is where the marks are)

1. **Log in to the CLI:** run `claude` once in a terminal to check you're signed in.
2. **Dry run** the whole live test once with throwaway messages, then label them, so the inbox starts
   clean. The agent only touches **untagged** rows, so old ones won't get in the way.
3. **Open these tabs, in this order:**
   1. https://wyd-beta.vercel.app/contact (the input)
   2. Supabase → Table Editor → `contact_messages` (sorted by `created_at`, newest last); widen the
      columns `message`, `category` and `urgent`
   3. VS Code / Finder showing `agents/triage/CLAUDE.md`, `agents/triage/inbox.mjs`,
      `agents/triage/.claude/settings.json`
   4. A terminal already in the agent folder: `cd ~/Desktop/claudeWYD?/agents/triage`
   5. `TRIAGE.md` scrolled to the scorecard (for the faults section)
4. **Have your NEW test messages ready** in a note. Never use the 5 class messages, since the
   brief says *new data*. Mix easy and tricky ones:
   - `My cake for tomorrow's birthday still says unconfirmed, please call me ASAP!!` → complaint, **urgent**
   - `Do you deliver to Whitefield on Sundays?` → question
   - `I want 2 dozen brownies for pickup on Friday, how much?` → order
   - `Hi! I'm an influencer with 80k followers, let's collab on a reel for your bakery 🙂` → tricky
     (spam or question?), which is great for the faults section
5. Use **your own email** in the form, so the auto-reply lands in your inbox and you can flash it on
   screen.
6. Turn on Do Not Disturb, set zoom to 125%, close other tabs, and make the terminal font big.

---

## 0:00–0:20 · Hook

**[Face cam + the WYD? welcome screen]**

*"Hi, I'm Pragati. This is WYD?, an app that helps young people in India's cities find company
for everyday plans. Every app gets a messy inbox, so I built an AI agent that triages it for me.
In the next seven minutes I'll show what it does, run it live on messages it has never seen,
explain what the LLM is actually doing, and show two places where it's weak."*

## 0:20–1:40 · 1 · Walkthrough: what it does, who it's for, how the parts connect

**[Contact page]** *"People reach us through this contact form. Each message is saved in Supabase,
I get an email alert, and they get an automatic reply."*

**[Supabase table]** *"Here's the inbox: the `contact_messages` table. I added two columns,
`category` and `urgent`. Nobody wants to read every message, so the agent fills these in."*

*"It's for whoever runs support. In a small team that's me. It answers one question: what do I
need to reply to first?"*

**[Draw or point at this flow; a hand-drawn slide is fine]**

```
Contact form ─▶ Supabase contact_messages (RLS: public can only insert)
                         ▲
Claude Code agent ──▶ inbox tool (node inbox.mjs) ──▶ secret-protected DB functions
   ▲  reads CLAUDE.md (job description)              triage_list / triage_set
   └─ allowed to run ONLY the inbox commands (.claude/settings.json)
```

*"Four parts: the **brain** is Claude, run with `claude -p`. Its **job description** is CLAUDE.md.
It gets **one tool**, my inbox script, which can list untagged messages and set a label. The
**guardrails**: it's only allowed those commands, the database functions need a server secret,
and there is no delete or email function at all. So even if the model wanted to delete
something, it can't."*

## 1:40–3:40 · 2 · Live test, ONE TAKE, no cuts

> Tip: say "starting the one-take test now" and keep talking the whole time, so the silence
> during the run isn't dead air.

1. **[Contact tab]** *"First, new messages it has never seen."* Type and send 3–4 messages from
   your note, at least the urgent complaint, the delivery question and the influencer one. Show
   the "Thanks" screen each time.
2. **[Supabase table → refresh]** *"Here they are: new rows, category and urgent empty."*
3. **[Terminal]** Type and run:
   ```
   claude -p "Triage every untagged message"
   ```
   *"I'm giving it one sentence. I'm not telling it which messages, which tools or in what order.
   It works that out itself."* While it runs (about 15–20 s): *"Right now it's reading its job
   description, calling the list tool, deciding a label for each message, and writing them back."*

   > Better for the video: run `node run.mjs` instead. It runs the exact same `claude -p` command,
   > prints each tool call live (🔧 `node inbox.mjs list`, 🔧 `node inbox.mjs set …`), and saves
   > the run (time, cost, tools, labels) to Supabase → `triage_runs`, which you can then show.
4. **[Terminal output]** Read out its table and the urgent list: *"It flagged the unconfirmed
   birthday cake as urgent, which is exactly what I'd want to answer first."*
5. **[Supabase → refresh]** *"And the labels are really in the database: category and urgent are
   filled in on every new row."* Point at each row.
6. **[Optional, 5 s]** Flash the auto-reply email in your inbox.

## 3:40–5:20 · 3 · How it works: what the LLM is actually doing

**[CLAUDE.md]** *"This is the agent's whole brain-side setup: plain English. The goal, the five
categories, the urgent rule, and the hard rules: never delete, never email, stop when every row
is tagged, then list the urgent ones."*

*"The LLM does three jobs here:"*

1. ***Plan.*** *"From one sentence it decides the steps. First, list what's untagged."*
2. ***Act through tools.*** **[inbox.mjs]** *"It can't touch the database directly. It writes a
   command, `node inbox.mjs list`, my code runs it, and the JSON result goes back to the model.
   Then, for each message, it calls `node inbox.mjs set <id> <category> <true|false>`. In my last
   run it used exactly one tool, Bash, for those two commands, and then ran `list` again to check
   nothing was left untagged."*
3. ***Judge.*** *"The actual labelling is the LLM reading each message against my definitions.
   'Delivery came 2 hours late and the cake was squashed' is a complaint, and urgent because the
   customer is upset and needs a fast reply."*

*"That loop (think, call a tool, read the result, decide the next step, and stop when the goal is
met) is what makes it an agent rather than a script. I also built the non-agent version, a
workflow where **my code** loops over the messages and makes one model call each. The model only
fills in the label there."*

**[TRIAGE.md scorecard]** *"On the same five messages: the agent got 5 out of 5, twice, with
identical labels. The workflow got 4, then 5, and one label changed between runs."*

## 5:20–6:40 · 4 · Two faults: what's wrong, why, and the fix

### Fault 1: ambiguous messages get inconsistent labels

**[Scorecard row + the eggless-cakes message, or your influencer message from the live test]**
*"'Do you have eggless chocolate cakes? Need one for Saturday.' Is that a question or an order?
The workflow said order, then question, on two runs with the same input. Even the agent flagged it
as a judgement call. And the influencer message I just sent could fairly be spam or a question."*

- **Why:** *"My categories overlap and I gave no examples, so the model is guessing at a boundary
  I never defined. LLMs aren't fully deterministic, so a borderline case can land either side."*
- **Fix:** *"Write tie-break rules into CLAUDE.md, for example 'asking if we have something is a
  question; naming a quantity, a date or a price is an order', plus two example messages per
  category. Add a `needs_review` flag for anything borderline, and re-run my five test messages
  after every prompt change to check nothing moved."*

### Fault 2: it's slow and expensive for a simple job

**[Scorecard: time and cost columns]**
*"Each agent run took about 16 to 18 seconds and cost around 30 to 35 cents for 9 messages. It
read about 125,000 tokens. The workflow did the same messages in about 9 seconds with about 1,700
tokens, on Gemini's free tier."*

- **Why:** *"Claude Code is a general-purpose agent. Every run loads its whole system prompt and
  tool instructions, and it takes several turns to plan and check, even though labelling five
  messages is a fixed, repetitive task."*
- **Fix:** *"Use the right tool for each job. Run the cheap workflow automatically on every new
  message, and keep the agent for the weekly pass over messy or flagged ones. I'd also try a
  smaller, cheaper model for the agent (`--model haiku`) and compare accuracy on my five test
  messages."*

> Spare fault if you finish early: *"My five categories were designed for a bakery, so real WYD?
> messages like 'how does this work?' get forced into `question`. There's no 'other'. The fix is
> to add an `other` category and let the agent suggest new categories when it sees a pattern."*

## 6:40–7:00 · Close

*"So: a Claude agent with one tool and strict guardrails that triages a real inbox, tested live on
new messages. The agent is the more accurate one; the workflow is the cheaper one. Next I'll add
tie-break rules and examples, and run the workflow on every new message. Thanks for watching!"*

---

## How to score the most marks

- **Hit all four numbered parts out loud**, using the same words as the brief: "Walkthrough…",
  "Live test…", "How it works…", "Fault one / fault two…". Markers tick boxes.
- **Live test = one continuous take.** Input (typing in the form), run (terminal) and output
  (terminal + refreshed Supabase) all on screen without cutting. Don't pause the recording.
- **Genuinely new data.** Type the messages live; don't reuse the 5 class messages. Include one
  tricky message on purpose, so you can point back to it in Fault 1.
- **Name the LLM's jobs specifically** (plan, act through tools, judge) using *your* files and
  commands, not generic AI talk.
- **Use your real numbers:** 5/5 twice, ~16–18 s, ~$0.30–0.35, ~125k tokens, against the workflow's
  4 then 5, ~9 s, ~1.7k tokens. Numbers make faults and fixes believable.
- **Faults need three parts each:** what's wrong (shown on screen), why it happens (the cause), and
  the specific fix.
- **Stay under 7:00.** Aim for 6:30 so a slow run doesn't push you over. Practise once with a timer.
- **If the run errors on camera**, don't stop. Say what you see ("it couldn't log in, let me check
  the session"), fix it, and carry on. Recovering live usually reads as competence.

## Quick commands

```
cd ~/Desktop/claudeWYD?/agents/triage
node run.mjs                     # runs the agent, shows tool calls, logs the run
claude -p "Triage every untagged message"   # same agent, not logged
node inbox.mjs list --all        # show every message with its labels
```
