-- Diario campagna, fase 1: migrazione additiva e non distruttiva.
-- Conserva integralmente journal_entries e aggiunge struttura per timeline,
-- sessioni, template componibili e sincronizzazione local-first.

alter table public.journal_entries add column if not exists client_id text;
alter table public.journal_entries add column if not exists session_id uuid;
alter table public.journal_entries add column if not exists category text not null default 'note';
alter table public.journal_entries add column if not exists action_key text;
alter table public.journal_entries add column if not exists occurred_at timestamptz;
alter table public.journal_entries add column if not exists structured_data jsonb not null default '{}'::jsonb;
alter table public.journal_entries add column if not exists source text not null default 'manual';
alter table public.journal_entries add column if not exists updated_at timestamptz not null default now();

update public.journal_entries
set occurred_at = coalesce(occurred_at, entry_date::timestamptz, now())
where occurred_at is null;

create unique index if not exists journal_entries_user_client_uidx
  on public.journal_entries(user_id, client_id)
  where client_id is not null;
create index if not exists journal_entries_character_occurred_idx
  on public.journal_entries(character_id, occurred_at desc);
create index if not exists journal_entries_category_idx
  on public.journal_entries(character_id, category);

create table if not exists public.journal_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id text,
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  session_no integer not null check (session_no > 0),
  title text not null,
  status text not null default 'active' check (status in ('active', 'closed')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  current_location_name text,
  summary text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (character_id, session_no),
  unique (user_id, client_id)
);

alter table public.journal_entries
  drop constraint if exists journal_entries_session_id_fkey;
alter table public.journal_entries
  add constraint journal_entries_session_id_fkey foreign key (session_id)
  references public.journal_sessions(id) on delete set null not valid;

create table if not exists public.journal_templates (
  id uuid primary key default gen_random_uuid(),
  client_id text,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'note',
  label text not null,
  sentence_pattern text not null,
  is_favorite boolean not null default false,
  usage_count integer not null default 0 check (usage_count >= 0),
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id)
);

alter table public.journal_sessions enable row level security;
alter table public.journal_templates enable row level security;

drop policy if exists journal_sessions_select_own on public.journal_sessions;
create policy journal_sessions_select_own on public.journal_sessions for select to authenticated
  using (user_id = auth.uid());
drop policy if exists journal_sessions_insert_own on public.journal_sessions;
create policy journal_sessions_insert_own on public.journal_sessions for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists journal_sessions_update_own on public.journal_sessions;
create policy journal_sessions_update_own on public.journal_sessions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists journal_sessions_delete_own on public.journal_sessions;
create policy journal_sessions_delete_own on public.journal_sessions for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists journal_templates_select_own on public.journal_templates;
create policy journal_templates_select_own on public.journal_templates for select to authenticated
  using (user_id = auth.uid());
drop policy if exists journal_templates_insert_own on public.journal_templates;
create policy journal_templates_insert_own on public.journal_templates for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists journal_templates_update_own on public.journal_templates;
create policy journal_templates_update_own on public.journal_templates for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists journal_templates_delete_own on public.journal_templates;
create policy journal_templates_delete_own on public.journal_templates for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.journal_sessions to authenticated;
grant select, insert, update, delete on public.journal_templates to authenticated;
