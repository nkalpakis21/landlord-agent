-- Add context and resolution fields to classifications
alter table public.classifications
  add column if not exists risk_level text check (risk_level in ('low', 'medium', 'high')),
  add column if not exists needs_more_context boolean default false,
  add column if not exists context_to_request text,
  add column if not exists can_suggest_resolution boolean default false,
  add column if not exists suggested_resolution text;

-- Backfill any rows without risk_level
update public.classifications
set risk_level = 'medium'
where risk_level is null;

-- Enforce NOT NULL
alter table public.classifications
  alter column risk_level set not null,
  alter column risk_level set default 'medium';
