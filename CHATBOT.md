# WYD? help chatbot (Pinecone)

A help assistant at **`/help`** answers questions about WYD? ("How do group chats work?",
"Who can see my phone number?") from a WYD? knowledge base stored in **Pinecone**. It is open to
everyone, signed in or not. It's linked from the welcome screen, the contact page and Profile.

> Note: CLAUDE.md limits the MVP to four services. Pinecone is added for this chatbot assignment
> only, and it doesn't touch any of the three core features.

## How it works (retrieval-augmented answers)

1. **Knowledge base:** `content/help.md` has 21 question-and-answer sections, covering what WYD?
   is, sign-up, the selfie, profiles, genders, posting a WYD, what can't be posted, who sees plans,
   joining, requests, group chats, notifications, cities, safety, reporting and blocking, editing
   and signing out, privacy and AI, contact, and price.
2. **Ingest:** `scripts/ingest-help.ts` splits the file into one chunk per `##` section and
   uploads them to the Pinecone index **`wyd-help`**, namespace **`faq`**. The index uses
   Pinecone's **integrated embedding** (hosted `llama-text-embed-v2`), so Pinecone turns the text
   into vectors itself and no other embedding service is needed.
3. **Search:** when someone asks a question, `lib/helpbot.ts` sends the question text to Pinecone
   (`searchRecords`, top 4) and keeps the passages that score above 0.2.
4. **Answer:**
   - **Gemini** (`GEMINI_API_KEY` + `GEMINI_MODEL`) writes a short, friendly reply using **only**
     those passages. If they don't cover the question, it points to the contact form.
   - **Fallback:** with no Gemini key, or if Gemini fails or times out (8s), the bot replies with
     the best-matching passage itself, so it still works with Pinecone alone.
   - If nothing matches, it suggests the contact form.
5. Each reply shows which help topics it came from ("From: …").

| Piece | File |
| --- | --- |
| Knowledge base | `content/help.md` |
| Upload to Pinecone | `scripts/ingest-help.ts` |
| Search + answer (server only) | `lib/helpbot.ts` |
| Server action (validates input, public) | `app/actions/help.ts` |
| Chat page | `app/help/page.tsx`, `components/HelpChat.tsx` |

The Pinecone and Gemini keys stay on the server and never reach the browser.

## Setup (one time)

1. **Create a free Pinecone account** at app.pinecone.io. The Starter plan is enough.
2. **Create an API key:** Pinecone console → **API Keys** → Create API key. Copy it.
3. **Add it yourself** (don't paste it in chat):
   - `.env.local`: `PINECONE_API_KEY=pcsk_...`
   - Vercel → project **wyd** → Settings → Environment Variables (Production): `PINECONE_API_KEY`
   - Optional: `PINECONE_INDEX` (defaults to `wyd-help`).
4. **Load the knowledge base** from the project folder:
   ```
   node scripts/ingest-help.ts
   ```
   It creates the `wyd-help` index the first time (about a minute), then prints
   `Upserted 21 help chunks into wyd-help/faq.`
5. **Redeploy** on Vercel so the site picks up the key.
6. Optional, for nicer answers: add a free `GEMINI_API_KEY` from aistudio.google.com in
   `.env.local` and Vercel. Without it, the bot quotes the best-matching passage.

## Updating answers

Edit `content/help.md`, keeping one `## Question` heading per topic, then run
`node scripts/ingest-help.ts` again. Chunks are replaced by their id, which comes from the heading.
If you rename or remove a heading, delete the old record in the Pinecone console.

## Demo checklist

- [ ] Pinecone console → Indexes → `wyd-help` shows **21 records** in namespace `faq`.
- [ ] Open https://wyd-beta.vercel.app/help and tap a starter question, e.g. "How do group chats
      work?". The answer appears with "From: How do group chats work?".
- [ ] With Gemini on, ask something off-topic ("What's the weather?"). The bot says it isn't sure
      and suggests the contact form. Without Gemini it quotes the closest passage instead.
