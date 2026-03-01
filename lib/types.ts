export interface DbEmailInsert {
  provider?: "gmail";
  provider_message_id: string;
  from_email: string;
  subject: string;
  body: string;
  received_at: string;
}

export interface ClassificationResult {
  type: "payment" | "maintenance" | "legal" | "casual" | "other";
  urgency: "low" | "medium" | "high";
  action_required: boolean;
  should_reply: boolean;
  confidence: number;
  suggested_reply: string | null;
  reasoning: string;
  deadline: string | null;
  risk_level: "low" | "medium" | "high";
  needs_more_context: boolean;
  context_to_request: string | null;
  can_suggest_resolution: boolean;
  suggested_resolution: string | null;
}
