// Loads the WYD? help knowledge base (content/help.md) into Pinecone for the help chatbot.
// Run after setting PINECONE_API_KEY in .env.local:  node scripts/ingest-help.ts
// Safe to re-run: it creates the index once, then replaces every chunk by its id.
import { readFileSync } from "node:fs";
import { Pinecone } from "@pinecone-database/pinecone";

try {
  process.loadEnvFile(".env.local");
} catch {}

const INDEX = process.env.PINECONE_INDEX || "wyd-help";
const NAMESPACE = "faq";

if (!process.env.PINECONE_API_KEY) {
  console.error("Add PINECONE_API_KEY to .env.local first (Pinecone console → API Keys).");
  process.exit(1);
}

// One chunk per "## Question" section, so each answer is retrieved whole.
const md = readFileSync("content/help.md", "utf8");
const chunks = md
  .split(/^## /m)
  .slice(1)
  .map((section) => {
    const [title, ...rest] = section.split("\n");
    const answer = rest.join("\n").trim();
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return { _id: id, title: title.trim(), chunk_text: `${title.trim()}\n${answer}` };
  });

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

// An index where Pinecone embeds the text itself (hosted llama-text-embed-v2), so no other AI key is needed.
await pc.indexes.createForModel({
  name: INDEX,
  cloud: "aws",
  region: "us-east-1",
  embed: { model: "llama-text-embed-v2", fieldMap: { text: "chunk_text" } },
  waitUntilReady: true,
  suppressConflicts: true,
});

const index = pc.index({ name: INDEX, namespace: NAMESPACE });
await index.upsertRecords({ records: chunks });
console.log(`Upserted ${chunks.length} help chunks into ${INDEX}/${NAMESPACE}.`);
