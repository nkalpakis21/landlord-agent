"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface PollButtonProps {
  disabled?: boolean;
  userId?: string;
}

export function PollButton({ disabled, userId }: PollButtonProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  async function handlePoll() {
    setLoading(true);
    setMessage(null);
    try {
      const url = userId ? `/api/process-email?userId=${userId}` : "/api/process-email";
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to poll");
      setMessage(
        data.processed > 0
          ? `Processed ${data.processed} new email(s)`
          : "No new emails"
      );
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to poll");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {message && (
        <span className="text-sm text-zinc-500 dark:text-zinc-400">{message}</span>
      )}
      <button
        onClick={handlePoll}
        disabled={disabled || loading}
        className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
      >
        {loading ? "Checking..." : "Check for new emails"}
      </button>
    </div>
  );
}
