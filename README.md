# Landlord AI Agent

AI agent that manages landlord-tenant communication: fetches emails from Gmail, classifies with LLM, and surfaces actionable items in an in-app inbox. Human approval required before sending replies.

## Features

- **Gmail integration**: OAuth connection, fetch emails from a specific landlord address
- **AI classification**: OpenAI GPT classifies type, urgency, action required, suggested reply
- **Decision logic**: Notify on legal, high urgency, or action required
- **In-app inbox**: Review emails, edit suggested replies, approve or ignore
- **Reminders**: Deadline-based reminders via cron

## Tech Stack

- Next.js 14+ (App Router, TypeScript)
- Supabase (Postgres, Auth)
- OpenAI (GPT-4o-mini, structured outputs)
- Gmail API
- Tailwind CSS

## Setup

**Requirements:** Node.js 20.9.0+ (for Next.js 16)

### 1. Install dependencies

```bash
npm install
```

### 2. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the SQL in `supabase/migrations/001_initial.sql` in the SQL Editor
3. Copy the project URL and anon key to `.env.local`
4. In Settings > API, copy the `service_role` key for `SUPABASE_SERVICE_ROLE_KEY`
5. In Authentication > URL Configuration, add `http://localhost:3000/api/auth/callback` to Redirect URLs

### 3. Google Cloud (Gmail API)

1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable the Gmail API
3. Create OAuth 2.0 credentials (Web application)
4. Add redirect URI: `http://localhost:3000/api/auth/gmail/callback` (and your production URL)
5. Copy Client ID and Client Secret to `.env.local`

### 4. OpenAI

1. Create an API key at [platform.openai.com](https://platform.openai.com)
2. Add to `.env.local` as `OPENAI_API_KEY`

### 5. Environment variables

```bash
cp .env.local.example .env.local
# Edit .env.local with your values
```

### 6. Run

```bash
npm run dev
```

## Usage

1. Sign up or sign in at `/auth`
2. Connect Gmail via the "Connect Gmail" button on the inbox
3. Set `TENANT_EMAIL` in `.env.local` to the tenant's email address (emails from this address in your inbox will be monitored)
4. Trigger email processing:
   - **Polling (MVP)**: `curl -X POST http://localhost:3000/api/process-email`
   - Or use a cron service (e.g. cron-job.org) to POST every 5 minutes
5. View inbox at `/inbox`, click an email to reply or ignore

## Polling vs Pub/Sub

- **Polling**: Simple, works locally. Call `/api/process-email` periodically.
- **Pub/Sub**: For production, set up GCP Pub/Sub topic, subscription with push to `/api/webhooks/gmail`, grant `gmail-api-push@system.gserviceaccount.com` publish permission, then call Gmail `watch()` when user connects Gmail.

## Vercel cron

When deployed to Vercel, reminders run hourly. Set `CRON_SECRET` in environment variables. Vercel automatically adds the `Authorization: Bearer <CRON_SECRET>` header.

## Project structure

```
app/
  inbox/page.tsx       # Inbox list
  email/[id]/         # Email detail + reply
  api/
    auth/              # Supabase auth, Gmail OAuth
    process-email/     # Polling: fetch & process new emails
    webhooks/gmail/    # Pub/Sub webhook
    reply/             # Send reply via Gmail
    ignore/            # Mark as ignored
    cron/reminders/    # Trigger due reminders
lib/
  ai.ts               # OpenAI classification
  gmail.ts            # Gmail API client
  decision.ts         # Notify logic
  pipeline.ts         # Process pipeline
```
