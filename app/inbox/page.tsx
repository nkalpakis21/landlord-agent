import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { InboxItem } from "@/components/inbox-item";
import { PollButton } from "@/components/poll-button";

export default async function InboxPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("gmail_refresh_token")
    .eq("id", user.id)
    .single();

  const hasGmail = !!profile?.gmail_refresh_token;

  const { data: emails } = await supabase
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
        type,
        urgency,
        risk_level,
        reasoning,
        suggested_reply,
        suggested_resolution,
        needs_more_context
      )
    `
    )
    .in("status", ["new", "needs_attention"])
    .order("received_at", { ascending: false });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto max-w-3xl">
        <div className="border-b border-zinc-200 bg-white px-4 py-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Inbox</h1>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Emails that need your attention
              </p>
            </div>
            <div className="flex items-center gap-3">
              {hasGmail && <PollButton userId={user.id} />}
              {!hasGmail && (
                <Link
                  href="/api/auth/gmail"
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Connect Gmail
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900">
          {!emails?.length ? (
            <div className="px-4 py-12 text-center text-zinc-500 dark:text-zinc-400">
              No emails need attention. Connect Gmail and set TENANT_EMAIL to
              start monitoring.
            </div>
          ) : (
            emails.map((email) => {
              const c = Array.isArray(email.classifications)
                ? email.classifications[0]
                : email.classifications;
              return (
                <InboxItem
                  key={email.id}
                  id={email.id}
                  subject={email.subject}
                  fromEmail={email.from_email}
                  summary={c?.reasoning ?? email.body?.slice(0, 200) ?? ""}
                  type={c?.type ?? "other"}
                  urgency={c?.urgency ?? "low"}
                  riskLevel={c?.risk_level}
                  suggestedReplyPreview={c?.suggested_reply}
                  suggestedResolutionPreview={c?.suggested_resolution}
                  needsMoreContext={c?.needs_more_context}
                  receivedAt={email.received_at}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
