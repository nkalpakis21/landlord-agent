import { google } from "googleapis";
import type { DbEmailInsert } from "./types";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.send",
];

export function getGmailClient(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials not configured");
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, `${baseUrl}/api/auth/gmail/callback`);
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.gmail({ version: "v1", auth: oauth2Client });
}

export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  payload?: {
    headers?: Array<{ name: string; value: string }>;
    body?: { data?: string };
    parts?: Array<{ mimeType: string; body?: { data?: string } }>;
  };
}

function getHeader(headers: Array<{ name: string; value: string }> | undefined, name: string): string {
  if (!headers) return "";
  const h = headers.find((x) => x.name.toLowerCase() === name.toLowerCase());
  return h?.value ?? "";
}

function decodeBody(payload: GmailMessage["payload"]): string {
  if (!payload) return "";
  let text = "";
  if (payload.body?.data) {
    text = Buffer.from(payload.body.data, "base64url").toString("utf-8");
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        text += Buffer.from(part.body.data, "base64url").toString("utf-8");
      }
    }
  }
  return text.trim();
}

export function parseGmailMessage(msg: GmailMessage): { from: string; subject: string; body: string } {
  const headers = msg.payload?.headers ?? [];
  const from = getHeader(headers, "From");
  const subject = getHeader(headers, "Subject");
  const body = decodeBody(msg.payload);
  return { from, subject, body };
}

/**
 * Fetch new messages from landlord. Uses historyId for incremental sync when available,
 * otherwise fetches recent messages with landlord filter.
 */
export async function fetchLandlordEmails(
  refreshToken: string,
  options?: { historyId?: string; maxResults?: number }
): Promise<DbEmailInsert[]> {
  const gmail = getGmailClient(refreshToken);
  const tenantEmail = process.env.TENANT_EMAIL?.toLowerCase().trim();
  if (!tenantEmail) {
    throw new Error("TENANT_EMAIL is not set");
  }

  const query = `from:${tenantEmail}`;
  const maxResults = options?.maxResults ?? 20;

  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults,
  });

  const messages = listRes.data.messages ?? [];
  const results: DbEmailInsert[] = [];

  for (const m of messages) {
    if (!m.id) continue;
    const full = await gmail.users.messages.get({
      userId: "me",
      id: m.id,
      format: "full",
    });
    const parsed = parseGmailMessage(full.data as GmailMessage);
    const receivedHeader = (full.data.payload?.headers ?? []).find(
      (h: { name?: string }) => h.name?.toLowerCase() === "date"
    );
    const dateStr = (receivedHeader as { value?: string })?.value ?? new Date().toISOString();
    const receivedAt = new Date(dateStr);

    results.push({
      provider: "gmail" as const,
      provider_message_id: m.id,
      from_email: parsed.from,
      subject: parsed.subject,
      body: parsed.body,
      received_at: receivedAt.toISOString(),
    });
  }

  return results;
}

/**
 * Get full message for replying (threadId, etc.)
 */
export async function getMessageForReply(refreshToken: string, messageId: string) {
  const gmail = getGmailClient(refreshToken);
  const res = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });
  const headers = (res.data.payload?.headers ?? []) as Array<{ name: string; value: string }>;
  const messageIdHeader = getHeader(headers, "Message-ID");
  const inReplyTo = getHeader(headers, "In-Reply-To");
  const references = getHeader(headers, "References");
  const subject = getHeader(headers, "Subject");
  const from = getHeader(headers, "From");
  const threadId = res.data.threadId ?? undefined;
  return {
    threadId,
    messageId: messageIdHeader || inReplyTo,
    references,
    subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
    from,
  };
}

/**
 * Send a reply to an existing thread.
 */
export async function sendReply(
  refreshToken: string,
  threadId: string,
  to: string,
  subject: string,
  body: string,
  references?: string,
  inReplyTo?: string
): Promise<void> {
  const gmail = getGmailClient(refreshToken);

  const lines: string[] = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
    "",
    body,
  ];
  if (inReplyTo) lines.splice(3, 0, `In-Reply-To: ${inReplyTo}`);
  if (references) lines.splice(3, 0, `References: ${references}`);

  const raw = Buffer.from(lines.join("\r\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
      threadId,
    },
  });
}
