-- For existing databases: migrate gmail_id -> provider_message_id + provider
-- Skip this migration if starting fresh with 001_initial.sql (which has the new schema)

-- Only run if gmail_id column exists
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'emails' and column_name = 'gmail_id'
  ) then
    alter table public.emails add column if not exists provider text not null default 'gmail';
    alter table public.emails add column if not exists provider_message_id text;
    update public.emails set provider_message_id = gmail_id where provider_message_id is null;
    alter table public.emails alter column provider_message_id set not null;
    alter table public.emails drop constraint if exists emails_user_id_gmail_id_key;
    alter table public.emails add constraint emails_user_provider_message_unique
      unique (user_id, provider, provider_message_id);
    alter table public.emails drop column gmail_id;
    alter table public.emails add constraint emails_provider_check
      check (provider in ('gmail'));
  end if;
end $$;
