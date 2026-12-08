import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Workflow triage: we write the steps, the model only fills in the label (one call per message).
export const CATEGORIES = ["question", "complaint", "order", "spam", "job"] as const;

const labelSchema = z.object({ category: z.enum(CATEGORIES), urgent: z.boolean() });
export type Label = z.infer<typeof labelSchema>;

const SYSTEM = `You label one customer contact message. Return JSON only:
{"category": "question" | "complaint" | "order" | "spam" | "job", "urgent": boolean}
- question: asking for information (products, availability, how something works).
- complaint: unhappy about something that already happened (late, damaged, wrong, rude).
- order: wants to buy or book something specific, or asks a price for a specific order.
- spam: promotions, scams, get-rich-quick, links, or anything unrelated to the business.
- job: applying for or asking about work.
- urgent: true only if a customer is upset about something that went wrong and needs a fast reply.
  Questions, orders, spam and job messages are not urgent.`;

const JSON_SCHEMA = {
  type: "object",
  properties: { category: { type: "string", enum: [...CATEGORIES] }, urgent: { type: "boolean" } },
  required: ["category", "urgent"],
};

export function triageReady() {
  return !!process.env.GEMINI_API_KEY && !!process.env.GEMINI_MODEL;
}

// One model call for one message. Returns the label and the tokens it used.
export async function labelMessage(message: string): Promise<{ label: Label; tokens: number }> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL!,
    contents: message,
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: "application/json",
      responseJsonSchema: JSON_SCHEMA,
      temperature: 0,
      abortSignal: AbortSignal.timeout(15000),
    },
  });
  const label = labelSchema.parse(JSON.parse(res.text ?? ""));
  return { label, tokens: res.usageMetadata?.totalTokenCount ?? 0 };
}
