import { createAdminClient } from "@/lib/supabase/admin";
import { processEmailsForUser } from "@/lib/pipeline";
import { NextResponse } from "next/server";

/**
 * Gmail Pub/Sub webhook. Receives push notifications when new mail arrives.
 * For polling (MVP), the cron hits /api/process-email instead.
 *
 * Pub/Sub payload format:
 * { "message": { "data": "<base64>", "messageId": "..." }, "subscription": "..." }
 * Decoded data contains: { "emailAddress": "...", "historyId": "..." }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = body.message;
    if (!message?.data) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const decoded = JSON.parse(
      Buffer.from(message.data, "base64").toString("utf-8")
    );
    const emailAddress = decoded.emailAddress;
    if (!emailAddress) {
      return NextResponse.json({ error: "No emailAddress in payload" }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    const matched = data?.users?.find((u) => u.email === emailAddress);
    if (!matched) {
      return NextResponse.json({ message: "User not found" });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("gmail_refresh_token")
      .eq("id", matched.id)
      .single();

    if (!profile?.gmail_refresh_token) {
      return NextResponse.json({ message: "Gmail not connected" });
    }

    await processEmailsForUser(matched.id, profile.gmail_refresh_token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Gmail webhook error:", err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
