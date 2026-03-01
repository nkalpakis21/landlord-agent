import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

/**
 * Vercel cron: trigger due reminders.
 * Set in vercel.json: "crons": [{ "path": "/api/cron/reminders", "schedule": "0 * * * *" }]
 * Protect with CRON_SECRET header.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data: due } = await supabase
    .from("reminders")
    .select("id, email_id")
    .lte("remind_at", now)
    .eq("triggered", false);

  if (!due?.length) {
    return NextResponse.json({ triggered: 0 });
  }

  const emailIds = due.map((r) => r.email_id);
  await supabase
    .from("emails")
    .update({ status: "needs_attention" })
    .in("id", emailIds);

  await supabase
    .from("reminders")
    .update({ triggered: true })
    .in("id", due.map((r) => r.id));

  return NextResponse.json({ triggered: due.length });
}
