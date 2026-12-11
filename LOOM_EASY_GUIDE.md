# Loom video: the easy version (WYD? inbox agent)

You're showing **one thing**: the AI that sorts messages people send to the WYD? team through the
contact form, so you know what to handle first.

**How it works now, in one breath:** a message arrives → **Gemini labels it instantly** (a fast
"workflow") → the **Claude agent reviews** the labels and fixes any that break the rules. Labels:

| Label | Means | Urgent? |
|---|---|---|
| `how_to` | "How does WYD work?", "How do I send my WYD only to women?" | never |
| `account` | Their own profile: pending, photo, can't log in, delete account | only if locked out and upset |
| `safety` | Another member was rude, harassing, fake, unsafe | **always** |
| `bug` | Something in the app is broken | only if they can't use WYD? at all |
| `feedback` | Ideas, suggestions, praise | never |
| `spam` | Ads, scams, links, **price questions**, cake orders, anything not about WYD? | never |

The video has the 4 parts the brief asks for. Aim for **6½ minutes**.

| Part | What you show | Time |
|---|---|---|
| 1. Walkthrough | What it does, who it's for, how the pieces connect | ~1½ min |
| 2. Live test | New messages → labels → agent review. **One take, no cuts** | ~2 min |
| 3. How it works | What the AI is actually doing inside | ~1½ min |
| 4. Two faults | Two weak spots, why they happen, how you'll fix them | ~1½ min |

---

## Step 1: Get ready (10 minutes, before you record)

**Open these 4 things:**

1. **The contact form:** https://wyd-beta.vercel.app/contact
2. **Supabase:** Table Editor → `contact_messages`. Widen the `message`, `category` and `urgent`
   columns. Sort by `created_at`.
3. **VS Code** with `agents/triage/CLAUDE.md` (the agent's instructions) and
   `agents/triage/inbox.mjs` (its one tool) open.
4. **A terminal** in the agent folder, with a big font:
   ```bash
   cd ~/Desktop/claudeWYD?/agents/triage
   ```

**Put these new messages in Notes.** The brief says *new data*, so these are ones it has never
seen:

| Message to type | Should become |
|---|---|
| `Someone I met on WYD keeps texting me after I said no, I feel unsafe` | safety, **urgent** |
| `How do I post a WYD only for women?` | how_to |
| `My profile has been pending for 2 days, when will it be approved?` | account |
| `Is there a premium plan? What's the price?` | spam (your rule: no price questions) |
| `Can you add a block button? A guy keeps liking all my WYDs` | **tricky**: safety or feedback? Save it for part 4 |

**Last checks:**
- Run `claude` once in the terminal to make sure you're logged in, then quit it.
- Turn on Do Not Disturb and close other tabs.
- Practise once with a timer.

---

## Step 2: Record (what to show and what to say)

*Italics = what you say. [Brackets] = what's on screen.*

### Intro (20 sec) · [your face + the WYD? home screen]

*"Hi, I'm Pragati. This is WYD?, an app that helps young people who moved to Indian cities find
company for everyday plans. You post a short plan, a WYD, like a tweet, and nearby people ask to
join. People also message us, the WYD? team, through a contact form. Some of those messages are
questions, some are spam, and some are safety problems that need me right now. So I built an AI
agent that sorts them. I'll show what it does, test it live, explain how it works, and show two
weak spots."*

### Part 1: Walkthrough (1½ min)

**[Contact form]**
*"Members reach the team here. Every message is saved in my database, Supabase."*

**[Supabase table]**
*"This is the inbox. Each message gets a category, like how_to, account, safety, bug, feedback or
spam, and an urgent flag. It's for whoever runs WYD? support, which right now is me. It answers
one question: what do I deal with first? The answer is always safety. If someone is being
harassed, that's urgent."*

**[CLAUDE.md]**
*"There are two AI parts:*
- *A **fast workflow**. The moment a message arrives, Gemini labels it. It's cheap and instant, so
  the inbox never has empty rows.*
- *A **Claude agent** that reviews the inbox. Its brain is Claude, its instructions are this
  file, and it has **one tool**, this small script, which can list messages and set a label.*

*The instructions explain what WYD? is, what each label means with examples, tie-break rules and
when something is urgent. The agent is only allowed to run that one script, and there's no
delete or email function. So it can't do damage."*

### Part 2: Live test (2 min). ONE TAKE, DON'T STOP RECORDING

Say: *"Live test now, one take, with messages it has never seen."*

1. **[Contact form]** Paste and send 4–5 messages from your note. Talk as you go: *"a safety
   problem… a how-to question… an account issue… a price question, which I treat as spam."*
2. **[Supabase → refresh]**
   *"They're already labelled, within seconds. That's the fast Gemini step. The unsafe one is
   marked safety and urgent."*
3. **[Terminal]** Type:
   ```bash
   node run.mjs --review
   ```
   *"Now the agent. I only tell it 'review every label and fix any that break your rules'. I don't
   tell it which messages or which steps."*
   While it runs (about 10–15 seconds), point at the 🔧 lines: *"First it lists every message… now
   it's fixing the one it disagrees with…"* (If nothing's wrong, it only lists them, and says all
   were correct.)
4. **[Terminal result]** Read it out loud: *"It checked every label. Here's what it changed and
   why, and the urgent one is the safety report."*
5. **[Supabase → refresh]** *"And the final labels are saved."* Point at the new rows.
6. *(Bonus, 5 sec)* **[Supabase → `triage_runs`]** *"Every run is logged: time, cost and every
   label."*

> **Want a guaranteed fix on camera?** Before recording, in Supabase change one old message's
> label to something wrong, e.g. set the "rude texts" message to `how_to`, urgent false. In my
> test, the agent spotted it and changed it back to safety + urgent, explaining why.

### Part 3: How it works (1½ min) · [CLAUDE.md and inbox.mjs]

*"Here's what the AI is actually doing. The agent has three jobs:*

1. ***Plan.** From one sentence, it decides the steps itself. First, list every message.*
2. ***Use tools.** It can't touch the database directly. It writes a command, `node inbox.mjs
   list`, my code runs it, and the result comes back to it. Then it runs `set` only on the
   labels it thinks are wrong.*
3. ***Judge.** It reads each message against my rules. For example: another member being rude is
   safety, and safety is always urgent. A price question is spam.*

*That loop is what makes it an agent rather than a normal program: think, use a tool, read the
result, decide what's next, and stop when it's done. The Gemini step is not an agent. My code
loops over messages and asks for one label each time. Both got all 9 of my earlier messages right,
with identical labels."*

### Part 4: Two faults (1½ min)

**Fault 1: messages that fit two labels**

**[Point at the "block button" message]**
*"'Can you add a block button? A guy keeps liking all my WYDs.' Is that feedback, because they're
asking for a feature, or safety, because someone's bothering them? It's honestly both, so the
label can go either way."*
- *Why: "My labels overlap, and a message can only get one. I only wrote tie-break rules for the
  cases I thought of."*
- *Fix: "Add more tie-break examples to CLAUDE.md, add a 'needs review' flag when the AI isn't
  sure, and re-test on a fixed set of messages every time I change the rules."*

**Fault 2: the agent is slow and costs money**

**[`triage_runs` table]**
*"Each agent run takes about 11 to 16 seconds and costs around 37 to 39 cents. Gemini labels a
message in a couple of seconds on the free tier."*
- *Why: "Claude Code is a big general-purpose agent. Every run loads lots of setup and works in
  several steps, even for a small repetitive job."*
- *Fix: "That's why the cheap Gemini step labels everything first, and the agent only reviews. In
  real life I'd run the review once a day, not on every message, and try a smaller, cheaper model
  for it."*

> Spare fault, if you have time: *"If Gemini is down, simple keyword rules take over. They're
> crude. While testing, 'The feed is not loading' came out as spam because 'feed' starts with
> 'fee', a price word. I fixed that one, but keyword rules will always miss things, so the agent
> review is there to catch them."*

### Close (15 sec)

*"So that's the WYD? inbox: Gemini labels every message instantly, and a Claude agent with one
tool and strict rules reviews and fixes the labels, so safety problems always reach me first.
Thanks for watching!"*

---

## Tips for top marks

- **Say the part names out loud:** "Part 1, walkthrough", "Part 2, live test" and so on.
- **Never pause the recording during part 2.** If something breaks, keep going and fix it on
  camera. That counts in your favour.
- **Use real numbers:** both methods 9/9 on the same messages, agent ~11–16 s and ~$0.37–0.39,
  Gemini a couple of seconds per message and free.
- **Each fault needs all three:** what's wrong, why, and the fix.
- **Stay under 7 minutes.** If you're running long, cut the bonus `triage_runs` step.

## Commands

```bash
cd ~/Desktop/claudeWYD?/agents/triage
node run.mjs --review      # agent re-checks every label, fixes wrong ones, logs the run
node run.mjs               # agent labels only empty rows (rare now: new ones are auto-labelled)
node inbox.mjs list --all  # see every message and its label
```
