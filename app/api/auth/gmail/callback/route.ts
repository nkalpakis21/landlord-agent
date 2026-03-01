import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { google } from "googleapis";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // user id

  if (!code || !state) {
    redirect("/inbox?error=gmail_oauth");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.id !== state) {
    redirect("/auth");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const redirectUri = `${baseUrl}/api/auth/gmail/callback`;

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials not configured");
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  const { tokens } = await oauth2Client.getToken(code);

  if (!tokens.refresh_token) {
    redirect("/inbox?error=gmail_no_refresh");
  }

  await supabase
    .from("profiles")
    .update({
      gmail_refresh_token: tokens.refresh_token,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  redirect("/inbox?gmail_connected=1");
}
