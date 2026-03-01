import { createClient } from "@supabase/supabase-js";

/**
 * Admin client for server-side operations that bypass RLS (e.g., cron jobs).
 * Use sparingly and only when the authenticated user context isn't available.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL");
  }
  return createClient(url, key);
}
