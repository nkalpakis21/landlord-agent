import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { EmailDetailClient } from "./email-detail-client";

export default async function EmailDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: email } = await supabase
    .from("emails")
    .select(
      `
      id,
      subject,
      from_email,
      body,
      received_at,
      status,
      classifications (
        id,
        type,
        urgency,
        action_required,
        should_reply,
        confidence,
        suggested_reply,
        reasoning,
        deadline
      )
    `
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!email) {
    notFound();
  }

  const c = Array.isArray(email.classifications)
    ? email.classifications[0]
    : email.classifications;

  return (
    <EmailDetailClient
      emailId={email.id}
      subject={email.subject}
      fromEmail={email.from_email}
      body={email.body}
      receivedAt={email.received_at}
      status={email.status}
      classification={
        c
          ? {
              type: c.type,
              urgency: c.urgency,
              actionRequired: c.action_required,
              shouldReply: c.should_reply,
              confidence: c.confidence,
              suggestedReply: c.suggested_reply,
              reasoning: c.reasoning,
              deadline: c.deadline,
            }
          : null
      }
    />
  );
}
