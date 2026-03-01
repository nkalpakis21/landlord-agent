"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Classification {
  type: string;
  urgency: string;
  actionRequired: boolean;
  shouldReply: boolean;
  confidence: number;
  suggestedReply: string | null;
  reasoning: string;
  deadline: string | null;
  riskLevel: string | null;
  needsMoreContext: boolean;
  contextToRequest: string | null;
  canSuggestResolution: boolean;
  suggestedResolution: string | null;
}

interface EmailDetailClientProps {
  emailId: string;
  subject: string;
  fromEmail: string;
  body: string;
  receivedAt: string;
  status: string;
  classification: Classification | null;
}

export function EmailDetailClient({
  emailId,
  subject,
  fromEmail,
  body,
  receivedAt,
  status,
  classification,
}: EmailDetailClientProps) {
  const router = useRouter();
  const [replyText, setReplyText] = useState(() => {
    if (classification?.needsMoreContext && classification?.suggestedReply) {
      return classification.suggestedReply;
    }
    return classification?.suggestedReply ?? "";
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    if (!replyText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailId, replyBody: replyText }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to send");
      }
      router.push("/inbox");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setLoading(false);
    }
  }

  async function handleIgnore() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ignore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailId }),
      });
      if (!res.ok) throw new Error("Failed to ignore");
      router.push("/inbox");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to ignore");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto max-w-3xl">
        <div className="border-b border-zinc-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Link
            href="/inbox"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Back to inbox
          </Link>
          <h1 className="mt-2 text-xl font-semibold">
            {subject || "(No subject)"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            From: {fromEmail} · {new Date(receivedAt).toLocaleString()}
          </p>
        </div>

        <div className="space-y-6 bg-white p-4 dark:bg-zinc-900">
          <section>
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Email content
            </h2>
            <pre className="mt-2 whitespace-pre-wrap rounded bg-zinc-100 p-4 text-sm dark:bg-zinc-800">
              {body || "(empty)"}
            </pre>
          </section>

          {classification && (
            <section>
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                AI classification
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded bg-zinc-200 px-2 py-1 text-sm dark:bg-zinc-700">
                  {classification.type}
                </span>
                <span
                  className={`rounded px-2 py-1 text-sm ${
                    classification.urgency === "high"
                      ? "bg-red-200 text-red-800 dark:bg-red-900/50 dark:text-red-300"
                      : classification.urgency === "medium"
                        ? "bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                        : "bg-zinc-200 dark:bg-zinc-700"
                  }`}
                >
                  {classification.urgency}
                </span>
                {classification.riskLevel === "high" && (
                  <span className="rounded bg-red-200 px-2 py-1 text-sm font-medium text-red-800 dark:bg-red-900/50 dark:text-red-300">
                    High risk – manual intervention required
                  </span>
                )}
                {classification.needsMoreContext && (
                  <span className="rounded bg-blue-200 px-2 py-1 text-sm text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    Needs more context from tenant
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {classification.reasoning}
              </p>
              {classification.needsMoreContext && classification.contextToRequest && (
                <div className="mt-2 rounded border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                    Context to request:
                  </p>
                  <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                    {classification.contextToRequest}
                  </p>
                </div>
              )}
              {classification.suggestedResolution && classification.riskLevel !== "high" && (
                <div className="mt-2 rounded border border-green-200 bg-green-50 p-3 dark:border-green-800 dark:bg-green-900/20">
                  <p className="text-sm font-medium text-green-800 dark:text-green-300">
                    Suggested resolution
                  </p>
                  <p className="mt-1 text-sm text-green-700 dark:text-green-400">
                    {classification.suggestedResolution}
                  </p>
                  <p className="mt-2 text-xs text-green-600 dark:text-green-500">
                    Review and decide whether to share this with the tenant or escalate to a professional.
                  </p>
                </div>
              )}
              {classification.deadline && (
                <p className="mt-2 text-sm text-zinc-500">
                  Deadline: {new Date(classification.deadline).toLocaleString()}
                </p>
              )}
            </section>
          )}

          {(classification?.shouldReply ?? true) && (
            <section>
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Reply
              </h2>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your reply..."
                rows={6}
                className="mt-2 w-full rounded border border-zinc-300 p-3 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </section>
          )}

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleSend}
              disabled={loading || !replyText.trim()}
              className="rounded bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {loading ? "Sending..." : "Approve & Send"}
            </button>
            <button
              onClick={handleIgnore}
              disabled={loading}
              className="rounded border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Ignore
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
