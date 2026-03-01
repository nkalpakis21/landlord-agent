-- profiles: link to auth.users (Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  gmail_refresh_token text,
  gmail_history_id text,
  gmail_watch_expiration bigint,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- emails
create table public.emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'gmail' check (provider in ('gmail')),
  provider_message_id text not null,
  from_email text not null,
  subject text not null,
  body text not null,
  received_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'needs_attention', 'replied', 'ignored')),
  created_at timestamptz default now(),
  unique(user_id, provider, provider_message_id)
);
create index idx_emails_user_status on public.emails(user_id, status);
create index idx_emails_received on public.emails(received_at desc);

-- classifications
create table public.classifications (
  id uuid primary key default gen_random_uuid(),
  email_id uuid not null references public.emails(id) on delete cascade,
  type text not null check (type in ('payment', 'maintenance', 'legal', 'casual', 'other')),
  urgency text not null check (urgency in ('low', 'medium', 'high')),
  action_required boolean not null,
  should_reply boolean not null,
  confidence real not null check (confidence >= 0 and confidence <= 1),
  suggested_reply text,
  reasoning text not null,
  deadline timestamptz,
  created_at timestamptz default now()
);
create unique index idx_classifications_email on public.classifications(email_id);

-- reminders
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email_id uuid not null references public.emails(id) on delete cascade,
  remind_at timestamptz not null,
  triggered boolean not null default false,
  created_at timestamptz default now()
);
create index idx_reminders_remind_at on public.reminders(remind_at) where not triggered;

-- RLS policies (user can only access own data)
alter table public.profiles enable row level security;
alter table public.emails enable row level security;
alter table public.classifications enable row level security;
alter table public.reminders enable row level security;

-- profiles: auto-create on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users can CRUD own emails" on public.emails for all using (auth.uid() = user_id);

create policy "Users can read classifications for own emails" on public.classifications for select using (
  exists (select 1 from public.emails e where e.id = email_id and e.user_id = auth.uid())
);

create policy "Users can read own reminders" on public.reminders for select using (auth.uid() = user_id);

-- Note: Service role (SUPABASE_SERVICE_ROLE_KEY) bypasses RLS for cron jobs
