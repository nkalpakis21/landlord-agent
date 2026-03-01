import { createAdminClient } from "@/lib/supabase/admin";
import { processEmailsForUser } from "@/lib/pipeline";
import { NextResponse } from "next/server";

/**
 * Polling endpoint: process new landlord emails for all users with Gmail connected.
 * Call from cron (e.g. every 5 min) or manually for testing.
 * Optional: pass ?userId=xxx to process only one user.
 */
export async function POST(request: Request) {
  const supabase = createAdminClient();
  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, gmail_refresh_token")
    .not("gmail_refresh_token", "is", null);

  if (!profiles?.length) {
    return NextResponse.json({ processed: 0, message: "No users with Gmail connected" });
  }

  const toProcess = userIdParam
    ? profiles.filter((p) => p.id === userIdParam)
    : profiles;

  let totalProcessed = 0;
  for (const profile of toProcess) {
    if (!profile.gmail_refresh_token) continue;
    try {
      const count = await processEmailsForUser(profile.id, profile.gmail_refresh_token);
      totalProcessed += count;
    } catch (err) {
      console.error(`Failed to process for user ${profile.id}:`, err);
    }
  }

  return NextResponse.json({ processed: totalProcessed });
}
