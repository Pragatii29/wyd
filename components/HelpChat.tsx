"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Loader2 } from "lucide-react";
import { askHelp } from "@/app/actions/help";
import { input, meta } from "@/lib/ui";

type Turn = { role: "user" | "bot"; text: string; sources?: string[] };

const STARTERS = ["How does WYD? work?", "Is it safe to meet people?", "How do group chats work?", "Who can see my phone number?"];

// The help chat: ask anything about WYD?; answers come from the help knowledge base.
export function HelpChat() {
  const [turns, setTurns] = useState<Turn[]>([
    { role: "bot", text: "Hi! I'm the WYD? assistant. Ask me anything about signing up, posting plans, chats or safety." },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const history = turns.slice(1).map(({ role, text }) => ({ role, text }));
    setTurns((t) => [...t, { role: "user", text: q }]);
    setDraft("");
    setBusy(true);
    let reply: Turn;
    try {
      const res = await askHelp(q, history);
      reply = res.ok ? { role: "bot", text: res.answer, sources: res.sources.map((s) => s.title) } : { role: "bot", text: res.error };
    } catch {
      reply = { role: "bot", text: "I couldn't reach the assistant. Check your connection and try again." };
    }
    setTurns((t) => [...t, reply]);
    setBusy(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <h1 className="mt-6 text-center font-display text-title">Ask WYD?</h1>
      <p className={`${meta} mt-1 text-center`}>Answers come from the WYD? help guide.</p>

      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-4" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={`flex flex-col gap-1 ${t.role === "user" ? "items-end" : "items-start"}`}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-body ${
                t.role === "user" ? "bg-ink text-on-ink" : "border border-line bg-surface text-ink shadow-card"
              }`}
            >
              {t.text}
            </p>
            {!!t.sources?.length && <p className={`${meta} max-w-[85%] px-1`}>From: {t.sources.slice(0, 2).join(" · ")}</p>}
          </div>
        ))}
        {busy && (
          <p className="flex items-center gap-2 self-start rounded-[20px] border border-line bg-surface px-4 py-2.5 text-body text-ink-2">
            <Loader2 size={16} className="animate-spin" /> Looking that up…
          </p>
        )}
        {turns.length === 1 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="stitch inline-flex h-9 items-center rounded-pill border border-line bg-surface px-4 text-label text-ink hover:bg-sunk">
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
        className="flex gap-2 pb-[calc(16px+env(safe-area-inset-bottom))] pt-2"
      >
        <label htmlFor="help-q" className="sr-only">
          Your question
        </label>
        <input id="help-q" maxLength={500} placeholder="Ask a question…" className={`${input} rounded-pill`} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label="Ask"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink text-on-ink transition duration-fast ease-out active:scale-[0.97] disabled:bg-sunk disabled:text-ink-3"
        >
          <ArrowUp size={20} />
        </button>
      </form>
      <p className={`${meta} pb-3 text-center`}>
        Still stuck? <Link href="/contact" className="underline">Contact the team</Link>
      </p>
    </div>
  );
}
