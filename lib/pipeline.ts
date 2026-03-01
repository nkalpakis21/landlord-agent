import { createAdminClient } from "@/lib/supabase/admin";
import { fetchLandlordEmails } from "@/lib/gmail";
import { classifyEmail } from "@/lib/ai";
import { shouldNotify } from "@/lib/decision";

/**
 * Process new landlord emails for a user. Fetches from Gmail, stores, classifies, runs decision logic.
 */
export async function processEmailsForUser(userId: string, refreshToken: string): Promise<number> {
  const supabase = createAdminClient();
  const landlordEmails = await fetchLandlordEmails(refreshToken, { maxResults: 20 });
  let processed = 0;

  for (const emailData of landlordEmails) {
    const { data: existing } = await supabase
      .from("emails")
      .select("id")
      .eq("user_id", userId)
      .eq("provider", "gmail")
      .eq("provider_message_id", emailData.provider_message_id)
      .single();

    if (existing) continue;

    const { data: email, error: insertError } = await supabase
      .from("emails")
      .insert({
        user_id: userId,
        provider: "gmail",
        provider_message_id: emailData.provider_message_id,
        from_email: emailData.from_email,
        subject: emailData.subject,
        body: emailData.body,
        received_at: emailData.received_at,
        status: "new",
      })
      .select("id")
      .single();

    if (insertError || !email) {
      console.error("Failed to insert email:", insertError);
      continue;
    }

    const classification = await classifyEmail(
      emailData.from_email,
      emailData.subject,
      emailData.body
    );

    await supabase.from("classifications").insert({
      email_id: email.id,
      type: classification.type,
      urgency: classification.urgency,
      action_required: classification.action_required,
      should_reply: classification.should_reply,
      confidence: classification.confidence,
      suggested_reply: classification.suggested_reply,
      reasoning: classification.reasoning,
      deadline: classification.deadline ? new Date(classification.deadline).toISOString() : null,
      risk_level: classification.risk_level,
      needs_more_context: classification.needs_more_context,
      context_to_request: classification.context_to_request,
      can_suggest_resolution: classification.can_suggest_resolution,
      suggested_resolution: classification.suggested_resolution,
    });

    let newStatus = "new";
    if (shouldNotify(classification)) {
      newStatus = "needs_attention";
    }
    await supabase.from("emails").update({ status: newStatus }).eq("id", email.id);

    if (classification.deadline) {
      const remindAt = new Date(classification.deadline);
      if (!isNaN(remindAt.getTime())) {
        await supabase.from("reminders").insert({
          user_id: userId,
          email_id: email.id,
          remind_at: remindAt.toISOString(),
          triggered: false,
        });
      }
    }

    processed++;
  }

  return processed;
}
