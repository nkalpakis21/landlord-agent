"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function Header() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [user, setUser] = useState<{ email?: string } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user ?? null));
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch("/api/unread-count")
      .then((r) => r.json())
      .then(({ count }) => setUnreadCount(count))
      .catch(() => setUnreadCount(0));
  }, [user, pathname]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  if (!user) return null;

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link
            href="/inbox"
            className="font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
          >
            Landlord AI Agent
          </Link>
          <Link
            href="/inbox"
            className="relative flex items-center gap-1 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Inbox
            {unreadCount != null && unreadCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {user.email}
          </span>
          <button
            onClick={handleSignOut}
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
