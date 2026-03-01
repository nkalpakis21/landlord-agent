import { createClient } from "@/lib/supabase/server";
import { getMessageForReply, sendReply } from "@/lib/gmail";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { emailId, replyBody } = body as { emailId?: string; replyBody?: string };

  if (!emailId || !replyBody?.trim()) {
    return NextResponse.json(
      { error: "Missing emailId or replyBody" },
      { status: 400 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("gmail_refresh_token")
    .eq("id", user.id)
    .single();

  if (!profile?.gmail_refresh_token) {
    return NextResponse.json(
      { error: "Gmail not connected" },
      { status: 400 }
    );
  }

  const { data: email } = await supabase
    .from("emails")
    .select("id, provider_message_id, from_email")
    .eq("id", emailId)
    .eq("user_id", user.id)
    .single();

  if (!email) {
    return NextResponse.json({ error: "Email not found" }, { status: 404 });
  }

  const msgInfo = await getMessageForReply(profile.gmail_refresh_token, email.provider_message_id);
  if (!msgInfo?.threadId) {
    return NextResponse.json(
      { error: "Could not get thread for reply" },
      { status: 500 }
    );
  }

  await sendReply(
    profile.gmail_refresh_token,
    msgInfo.threadId,
    msgInfo.from,
    msgInfo.subject,
    replyBody.trim(),
    msgInfo.references,
    msgInfo.messageId
  );

  await supabase
    .from("emails")
    .update({ status: "replied" })
    .eq("id", emailId)
    .eq("user_id", user.id);

  return NextResponse.json({ ok: true });
}
