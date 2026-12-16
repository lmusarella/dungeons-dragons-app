-- Context Registry del diario: schema additivo, collaborativo e non distruttivo.
-- Non modifica il significato delle righe storiche di journal_entries.

create table if not exists public.contexts (
  id uuid primary key default gen_random_uuid(),
  client_id text,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  description text,
  campaign_name text,
  dungeon_master_name text,
  cover_image_url text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_user_id, client_id)
);

alter table public.contexts add column if not exists cover_image_url text;

create table if not exists public.context_members (
  context_id uuid not null references public.contexts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor', 'viewer')),
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (context_id, user_id)
);

create table if not exists public.context_entities (
  id uuid primary key default gen_random_uuid(),
  client_id text,
  context_id uuid not null references public.contexts(id) on delete cascade,
  category text not null check (category in ('characters', 'party', 'places', 'organizations', 'deities')),
  name text not null check (length(btrim(name)) between 1 and 120),
  nickname text,
  subtype text,
  species text,
  role text,
  description text,
  portrait_url text,
  linked_character_id uuid references public.characters(id) on delete set null,
  parent_entity_id uuid references public.context_entities(id) on delete set null,
  attributes jsonb not null default '{}'::jsonb,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version > 0),
  unique (context_id, client_id)
);

create table if not exists public.context_entity_relations (
  id uuid primary key default gen_random_uuid(),
  context_id uuid not null references public.contexts(id) on delete cascade,
  source_entity_id uuid not null references public.context_entities(id) on delete cascade,
  target_entity_id uuid not null references public.context_entities(id) on delete cascade,
  relation_type text not null default 'related',
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (source_entity_id, target_entity_id, relation_type),
  check (source_entity_id <> target_entity_id)
);

alter table public.characters add column if not exists context_id uuid references public.contexts(id) on delete set null;
alter table public.characters add column if not exists context_setup_completed boolean not null default false;
alter table public.journal_entries add column if not exists context_id uuid references public.contexts(id) on delete set null;

create table if not exists public.journal_event_entities (
  id uuid primary key default gen_random_uuid(),
  journal_event_id uuid not null references public.journal_entries(id) on delete cascade,
  context_entity_id uuid references public.context_entities(id) on delete set null,
  entity_name text not null,
  entity_category text not null,
  reference_role text not null default 'related',
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists contexts_owner_idx on public.contexts(owner_user_id, is_archived);
create index if not exists context_members_user_idx on public.context_members(user_id, context_id);
create index if not exists context_entities_context_category_idx on public.context_entities(context_id, category, is_archived);
create index if not exists context_entities_context_name_idx on public.context_entities(context_id, lower(name));
create index if not exists context_relations_context_idx on public.context_entity_relations(context_id, source_entity_id);

drop function if exists public.create_owned_context(text, text, text, text);
create or replace function public.create_owned_context(
  p_client_id text,
  p_name text,
  p_description text default null,
  p_dungeon_master_name text default null,
  p_cover_image_url text default null
) returns public.contexts
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  created_context public.contexts;
begin
  if auth.uid() is null then raise exception 'Autenticazione richiesta'; end if;
  insert into public.contexts (client_id, owner_user_id, name, description, dungeon_master_name, cover_image_url)
  values (p_client_id, auth.uid(), btrim(p_name), nullif(btrim(p_description), ''), nullif(btrim(p_dungeon_master_name), ''), nullif(btrim(p_cover_image_url), ''))
  returning * into created_context;
  return created_context;
end;
$$;
create index if not exists characters_context_idx on public.characters(context_id) where context_id is not null;
create index if not exists journal_event_entities_event_idx on public.journal_event_entities(journal_event_id);

create or replace function public.can_read_context(p_context_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.contexts c
    where c.id = p_context_id
      and (c.owner_user_id = auth.uid() or exists (
        select 1 from public.context_members m where m.context_id = c.id and m.user_id = auth.uid()
      ))
  );
$$;

create or replace function public.can_write_context(p_context_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.contexts c
    where c.id = p_context_id
      and (c.owner_user_id = auth.uid() or exists (
        select 1 from public.context_members m
        where m.context_id = c.id and m.user_id = auth.uid() and m.role = 'editor'
      ))
  );
$$;

create or replace function public.ensure_character_context(p_character_id uuid)
returns public.contexts
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_character public.characters; v_context public.contexts;
begin
  select * into v_character from public.characters
  where id = p_character_id and user_id = auth.uid() for update;
  if not found then raise exception 'Personaggio non accessibile'; end if;
  if v_character.context_id is not null then
    select * into v_context from public.contexts where id = v_character.context_id;
    return v_context;
  end if;
  if v_character.context_setup_completed then return null; end if;
  insert into public.contexts(owner_user_id, name)
  values (auth.uid(), 'Contesto di ' || coalesce(nullif(btrim(v_character.name), ''), 'personaggio'))
  returning * into v_context;
  update public.characters set context_id = v_context.id, context_setup_completed = true where id = p_character_id;
  return v_context;
end;
$$;

create or replace function public.set_character_context(p_character_id uuid, p_context_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from public.characters where id = p_character_id and user_id = auth.uid()) then
    raise exception 'Personaggio non accessibile';
  end if;
  if p_context_id is not null and not public.can_read_context(p_context_id) then
    raise exception 'Contesto non accessibile';
  end if;
  update public.characters set context_id = p_context_id, context_setup_completed = true where id = p_character_id;
end;
$$;

create or replace function public.add_context_member_by_email(p_context_id uuid, p_email text, p_role text)
returns public.context_members
language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare v_user_id uuid; v_member public.context_members;
begin
  if p_role not in ('editor', 'viewer') then raise exception 'Ruolo non valido'; end if;
  if not exists (select 1 from public.contexts where id = p_context_id and owner_user_id = auth.uid()) then
    raise exception 'Solo il proprietario può gestire gli accessi';
  end if;
  select id into v_user_id from auth.users where lower(email) = lower(btrim(p_email));
  if v_user_id is null then raise exception 'Utente non trovato'; end if;
  if v_user_id = auth.uid() then raise exception 'Il proprietario non va aggiunto come membro'; end if;
  insert into public.context_members(context_id, user_id, role, invited_by)
  values (p_context_id, v_user_id, p_role, auth.uid())
  on conflict (context_id, user_id) do update set role = excluded.role, updated_at = now()
  returning * into v_member;
  return v_member;
end;
$$;

create or replace function public.validate_character_context_assignment()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or new.context_id is null or new.context_id is not distinct from old.context_id then return new; end if;
  if new.user_id <> auth.uid() or not public.can_read_context(new.context_id) then
    raise exception 'Contesto non accessibile per questo personaggio';
  end if;
  new.context_setup_completed := true;
  return new;
end;
$$;

drop trigger if exists characters_validate_context on public.characters;
create trigger characters_validate_context before update of context_id on public.characters
for each row execute function public.validate_character_context_assignment();

create or replace function public.prepare_context_entity_write()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.parent_entity_id is not null and not exists (
    select 1 from public.context_entities parent where parent.id = new.parent_entity_id and parent.context_id = new.context_id
  ) then raise exception 'La relazione gerarchica deve restare nello stesso contesto'; end if;
  if tg_op = 'INSERT' then
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.updated_by := coalesce(auth.uid(), new.updated_by);
    new.version := 1;
  else
    new.created_by := old.created_by;
    new.updated_by := coalesce(auth.uid(), new.updated_by);
    new.version := old.version + 1;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists context_entities_prepare_write on public.context_entities;
create trigger context_entities_prepare_write before insert or update on public.context_entities
for each row execute function public.prepare_context_entity_write();

create or replace function public.validate_context_relation()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from public.context_entities where id = new.source_entity_id and context_id = new.context_id)
    or not exists (select 1 from public.context_entities where id = new.target_entity_id and context_id = new.context_id) then
    raise exception 'Le entità collegate devono appartenere allo stesso contesto';
  end if;
  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end;
$$;

drop trigger if exists context_relations_validate on public.context_entity_relations;
create trigger context_relations_validate before insert or update on public.context_entity_relations
for each row execute function public.validate_context_relation();

alter table public.contexts enable row level security;
alter table public.context_members enable row level security;
alter table public.context_entities enable row level security;
alter table public.context_entity_relations enable row level security;
alter table public.journal_event_entities enable row level security;

drop policy if exists contexts_read_authorized on public.contexts;
create policy contexts_read_authorized on public.contexts for select to authenticated using (public.can_read_context(id));
drop policy if exists contexts_insert_owner on public.contexts;
create policy contexts_insert_owner on public.contexts for insert to authenticated with check (owner_user_id = auth.uid());
drop policy if exists contexts_update_owner on public.contexts;
create policy contexts_update_owner on public.contexts for update to authenticated using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
drop policy if exists contexts_delete_owner on public.contexts;
create policy contexts_delete_owner on public.contexts for delete to authenticated using (owner_user_id = auth.uid());

drop policy if exists context_members_read_authorized on public.context_members;
create policy context_members_read_authorized on public.context_members for select to authenticated using (public.can_read_context(context_id));
drop policy if exists context_members_owner_write on public.context_members;
create policy context_members_owner_write on public.context_members for all to authenticated
  using (exists (select 1 from public.contexts c where c.id = context_id and c.owner_user_id = auth.uid()))
  with check (exists (select 1 from public.contexts c where c.id = context_id and c.owner_user_id = auth.uid()));

drop policy if exists context_entities_read_authorized on public.context_entities;
create policy context_entities_read_authorized on public.context_entities for select to authenticated using (public.can_read_context(context_id));
drop policy if exists context_entities_write_authorized on public.context_entities;
create policy context_entities_write_authorized on public.context_entities for all to authenticated
  using (public.can_write_context(context_id)) with check (public.can_write_context(context_id));

drop policy if exists context_relations_read_authorized on public.context_entity_relations;
create policy context_relations_read_authorized on public.context_entity_relations for select to authenticated using (public.can_read_context(context_id));
drop policy if exists context_relations_write_authorized on public.context_entity_relations;
create policy context_relations_write_authorized on public.context_entity_relations for all to authenticated
  using (public.can_write_context(context_id)) with check (public.can_write_context(context_id));

drop policy if exists journal_event_entities_own on public.journal_event_entities;
create policy journal_event_entities_own on public.journal_event_entities for all to authenticated
  using (exists (select 1 from public.journal_entries e where e.id = journal_event_id and e.user_id = auth.uid()))
  with check (exists (select 1 from public.journal_entries e where e.id = journal_event_id and e.user_id = auth.uid()));

revoke all on function public.can_read_context(uuid) from public;
revoke all on function public.can_write_context(uuid) from public;
revoke all on function public.create_owned_context(text, text, text, text, text) from public;
revoke all on function public.ensure_character_context(uuid) from public;
revoke all on function public.set_character_context(uuid, uuid) from public;
revoke all on function public.add_context_member_by_email(uuid, text, text) from public;
grant execute on function public.can_read_context(uuid) to authenticated;
grant execute on function public.can_write_context(uuid) to authenticated;
grant execute on function public.create_owned_context(text, text, text, text, text) to authenticated;
grant execute on function public.ensure_character_context(uuid) to authenticated;
grant execute on function public.set_character_context(uuid, uuid) to authenticated;
grant execute on function public.add_context_member_by_email(uuid, text, text) to authenticated;
grant select, insert, update, delete on public.contexts, public.context_members, public.context_entities, public.context_entity_relations, public.journal_event_entities to authenticated;
