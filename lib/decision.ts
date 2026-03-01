import type { ClassificationResult } from "./types";

/**
 * Determine if the user should be notified about this email.
 * Rules: legal type, high urgency, or action required.
 */
export function shouldNotify(classification: ClassificationResult): boolean {
  return (
    classification.type === "legal" ||
    classification.urgency === "high" ||
    classification.action_required === true
  );
}
