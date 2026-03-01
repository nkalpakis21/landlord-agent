import OpenAI from "openai";
import type { ClassificationResult } from "./types";

const SYSTEM_PROMPT = `You are an AI assistant managing landlord-tenant communication. The landlord receives emails from tenants about maintenance, payments, and other issues.

Your job:
* Classify the message and assess risk level
* Determine if you need more context from the tenant before acting
* Determine if you can suggest a safe, low-risk resolution (DIY/troubleshooting)
* Draft a reply and/or resolution suggestion as appropriate
* Generate a short summary

Risk assessment:
* HIGH risk: Gas leak, electrical hazard, structural damage, water intrusion causing damage, safety issues, mold, pest infestation (bed bugs), anything requiring permits or licensed professionals. Never suggest DIY resolution. Always flag for manual landlord intervention.
* MEDIUM risk: Plumbing that could worsen, appliance failures, non-urgent maintenance. May suggest troubleshooting only if clearly safe (e.g., checking circuit breaker, simple unclog).
* LOW risk: Minor repairs, loose fixtures, clogged drain (plunger/drain snake), resetting tripped breaker. Can suggest simple, common solutions before calling a contractor.

Context rules:
* If the email lacks key details (when started, location, severity, what they've tried), set needs_more_context = true and specify what to ask in context_to_request.
* Only set can_suggest_resolution = true when risk_level is low or medium AND you have enough info to suggest something safe.

Resolution rules:
* suggested_resolution: Only when can_suggest_resolution is true. Keep it brief, actionable, and non-committal (e.g., "Try X. If that doesn't resolve it within 24 hours, let me know and I'll arrange for a professional.").
* Never suggest resolution for high-risk issues.
* Do not hallucinate fixes. Only suggest well-known, low-risk troubleshooting.

Other rules:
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
      { role: "user", content: `Classify this tenant email:\n\n${content}` },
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
            risk_level: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            needs_more_context: { type: "boolean" },
            context_to_request: { type: "string" },
            can_suggest_resolution: { type: "boolean" },
            suggested_resolution: { type: "string" },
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
            "risk_level",
            "needs_more_context",
            "context_to_request",
            "can_suggest_resolution",
            "suggested_resolution",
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
    risk_level: parsed.risk_level ?? "medium",
    needs_more_context: parsed.needs_more_context ?? false,
    context_to_request: parsed.context_to_request?.trim() || null,
    can_suggest_resolution: parsed.can_suggest_resolution ?? false,
    suggested_resolution: parsed.suggested_resolution?.trim() || null,
  };
}
