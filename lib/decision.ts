import type { ClassificationResult } from "./types";

/**
 * Determine if the user (landlord) should be notified about this email.
 * Rules: legal type, high urgency, action required, high risk, or needs more context.
 */
export function shouldNotify(classification: ClassificationResult): boolean {
  return (
    classification.type === "legal" ||
    classification.urgency === "high" ||
    classification.action_required === true ||
    classification.risk_level === "high" ||
    classification.needs_more_context === true
  );
}

/**
 * Whether the AI suggested a low-risk resolution the landlord can review.
 * Only true when risk is low/medium and a resolution was suggested.
 */
export function hasSuggestedResolution(
  classification: ClassificationResult
): boolean {
  return (
    classification.can_suggest_resolution === true &&
    !!classification.suggested_resolution &&
    classification.risk_level !== "high"
  );
}
