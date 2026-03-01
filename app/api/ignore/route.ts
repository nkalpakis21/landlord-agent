import { createClient } from "@/lib/supabase/server";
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
  const { emailId } = body as { emailId?: string };

  if (!emailId) {
    return NextResponse.json(
      { error: "Missing emailId" },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("emails")
    .update({ status: "ignored" })
    .eq("id", emailId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
