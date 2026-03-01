import OpenAI from "openai";
import type { ClassificationResult } from "./types";

const SYSTEM_PROMPT = `You are an AI assistant managing tenant-landlord communication.

Your job:
* Classify the message
* Determine urgency and required action
* Decide if a reply is needed
* Draft a reply if appropriate
* Generate a short summary

Rules:
* Be conservative. If unsure, mark action_required = true
* Flag anything legal or urgent
* Never agree to payments or commitments beyond basic confirmations
* Suggested replies must be polite, concise, and neutral
* Do not hallucinate facts not present in the email`;

export async function classifyEmail(
  from: string,
  subject: string,
  body: string
): Promise<ClassificationResult> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const content = `From: ${from}\nSubject: ${subject}\n\n${body}`.slice(0, 8000);

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Classify this landlord email:\n\n${content}` },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "email_classification",
        strict: true,
        schema: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["payment", "maintenance", "legal", "casual", "other"],
            },
            urgency: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            action_required: { type: "boolean" },
            should_reply: { type: "boolean" },
            confidence: { type: "number" },
            suggested_reply: { type: "string" },
            reasoning: { type: "string" },
            deadline: { type: "string" },
          },
          required: [
            "type",
            "urgency",
            "action_required",
            "should_reply",
            "confidence",
            "suggested_reply",
            "reasoning",
            "deadline",
          ],
          additionalProperties: false,
        },
      },
    },
  });

  const text = response.choices[0]?.message?.content;
  if (!text) {
    throw new Error("No classification output from OpenAI");
  }

  const parsed = JSON.parse(text) as ClassificationResult;

  if (parsed.deadline && isNaN(Date.parse(parsed.deadline))) {
    parsed.deadline = null;
  }

  return {
    type: parsed.type,
    urgency: parsed.urgency,
    action_required: parsed.action_required,
    should_reply: parsed.should_reply,
    confidence: Math.max(0, Math.min(1, parsed.confidence)),
    suggested_reply: parsed.suggested_reply?.trim() || null,
    reasoning: parsed.reasoning,
    deadline: parsed.deadline?.trim() || null,
  };
}
