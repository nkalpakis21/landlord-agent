import Link from "next/link";

interface InboxItemProps {
  id: string;
  subject: string;
  fromEmail: string;
  summary: string;
  type: string;
  urgency: string;
  riskLevel?: string | null;
  suggestedReplyPreview?: string | null;
  suggestedResolutionPreview?: string | null;
  needsMoreContext?: boolean;
  receivedAt: string;
}

export function InboxItem({
  id,
  subject,
  fromEmail,
  summary,
  type,
  urgency,
  riskLevel,
  suggestedReplyPreview,
  suggestedResolutionPreview,
  needsMoreContext,
  receivedAt,
}: InboxItemProps) {
  return (
    <Link
      href={`/email/${id}`}
      className="block border-b border-zinc-200 px-4 py-4 transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">
            {subject || "(No subject)"}
          </h3>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            From: {fromEmail}
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-300">
            {summary}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-700">
              {type}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-xs ${
                urgency === "high"
                  ? "bg-red-200 text-red-800 dark:bg-red-900/50 dark:text-red-300"
                  : urgency === "medium"
                    ? "bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                    : "bg-zinc-200 dark:bg-zinc-700"
              }`}
            >
              {urgency}
            </span>
            {riskLevel === "high" && (
              <span className="rounded bg-red-200 px-2 py-0.5 text-xs text-red-800 dark:bg-red-900/50 dark:text-red-300">
                High risk
              </span>
            )}
            {needsMoreContext && (
              <span className="rounded bg-blue-200 px-2 py-0.5 text-xs text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                Needs context
              </span>
            )}
          </div>
          {suggestedResolutionPreview && (
            <p className="mt-2 line-clamp-1 text-xs text-green-700 dark:text-green-400">
              Resolution: {suggestedResolutionPreview}
            </p>
          )}
          {suggestedReplyPreview && !suggestedResolutionPreview && (
            <p className="mt-2 line-clamp-1 text-xs italic text-zinc-500 dark:text-zinc-400">
              Suggested: {suggestedReplyPreview}
            </p>
          )}
        </div>
        <time
          dateTime={receivedAt}
          className="shrink-0 text-xs text-zinc-400 dark:text-zinc-500"
        >
          {new Date(receivedAt).toLocaleDateString()}
        </time>
      </div>
    </Link>
  );
}
