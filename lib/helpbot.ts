import "server-only";
import { GoogleGenAI } from "@google/genai";
import { Pinecone } from "@pinecone-database/pinecone";

// The WYD? help chatbot: Pinecone finds the most relevant parts of the help knowledge base
// (content/help.md, loaded by scripts/ingest-help.ts), then Gemini answers from them.
// Without a Gemini key, or if it fails, the best-matching passage is returned as the answer.

const INDEX = process.env.PINECONE_INDEX || "wyd-help";
const NAMESPACE = "faq";

export type HelpSource = { title: string; text: string };
export type HelpTurn = { role: "user" | "bot"; text: string };

export function helpbotReady() {
  return !!process.env.PINECONE_API_KEY;
}

async function search(question: string): Promise<HelpSource[]> {
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
  const res = await pc.index({ name: INDEX, namespace: NAMESPACE }).searchRecords({
    query: { topK: 4, inputs: { text: question } },
    fields: ["title", "chunk_text"],
  });
  return res.result.hits
    .filter((h) => h._score > 0.2)
    .map((h) => {
      const f = h.fields as { title?: string; chunk_text?: string };
      return { title: f.title ?? "", text: f.chunk_text ?? "" };
    });
}

const SYSTEM = `You are the WYD? help assistant. WYD? helps young people in India's metro cities find
company for everyday plans. Answer the member's question using ONLY the help passages provided.
Be friendly, short (2 to 4 sentences) and practical. If the passages don't cover it, say you're
not sure and suggest the contact form at /contact. Never invent features, prices or policies.`;

async function writeAnswer(question: string, history: HelpTurn[], sources: HelpSource[]) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) return null;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const context = sources.map((s, i) => `[${i + 1}] ${s.text}`).join("\n\n");
    const recent = history.slice(-6).map((t) => `${t.role === "user" ? "Member" : "Assistant"}: ${t.text}`).join("\n");
    const res = await ai.models.generateContent({
      model,
      contents: `Help passages:\n${context}\n\nConversation so far:\n${recent}\n\nMember: ${question}`,
      config: { systemInstruction: SYSTEM, abortSignal: AbortSignal.timeout(8000) },
    });
    return res.text?.trim() || null;
  } catch (err) {
    console.warn("[helpbot] answer failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function answerHelp(question: string, history: HelpTurn[]) {
  const sources = await search(question);
  if (sources.length === 0) {
    return {
      answer: "I'm not sure about that one. You can ask the WYD? team through the contact form at /contact.",
      sources,
      path: "none" as const,
    };
  }
  const ai = await writeAnswer(question, history, sources);
  if (ai) return { answer: ai, sources, path: "ai" as const };
  // Fallback: the best-matching passage, without its question line.
  const best = sources[0].text.split("\n").slice(1).join(" ").trim();
  return { answer: best, sources, path: "passage" as const };
}
