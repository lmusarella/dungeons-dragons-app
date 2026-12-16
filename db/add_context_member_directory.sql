-- Directory utenti e assegnazione puntuale dei permessi ai contesti.
-- La ricerca richiede almeno tre caratteri e restituisce al massimo dodici risultati.

create or replace function public.search_context_users(p_query text)
returns table(user_id uuid, email text, display_name text)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare normalized_query text := lower(btrim(coalesce(p_query, '')));
begin
  if auth.uid() is null then raise exception 'Autenticazione richiesta'; end if;
  if length(normalized_query) < 3 then return; end if;

  return query
  select u.id,
         coalesce(u.email, '')::text,
         coalesce(nullif(btrim(p.display_name), ''), split_part(coalesce(u.email, ''), '@', 1))::text
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id <> auth.uid()
    and (lower(coalesce(u.email, '')) like '%' || normalized_query || '%'
      or lower(coalesce(p.display_name, '')) like '%' || normalized_query || '%')
  order by coalesce(nullif(btrim(p.display_name), ''), u.email)
  limit 12;
end;
$$;

create or replace function public.list_context_members_detailed(p_context_id uuid)
returns table(user_id uuid, role text, email text, display_name text, created_at timestamptz, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.can_read_context(p_context_id) then raise exception 'Contesto non accessibile'; end if;
  return query
  select m.user_id,
         m.role,
         coalesce(u.email, '')::text,
         coalesce(nullif(btrim(p.display_name), ''), split_part(coalesce(u.email, ''), '@', 1))::text,
         m.created_at,
         m.updated_at
  from public.context_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.context_id = p_context_id
  order by coalesce(nullif(btrim(p.display_name), ''), u.email);
end;
$$;

create or replace function public.set_context_member(p_context_id uuid, p_user_id uuid, p_role text)
returns public.context_members
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare saved_member public.context_members;
begin
  if p_role not in ('editor', 'viewer') then raise exception 'Ruolo non valido'; end if;
  if not exists (select 1 from public.contexts where id = p_context_id and owner_user_id = auth.uid()) then
    raise exception 'Solo il proprietario può gestire gli accessi';
  end if;
  if p_user_id = auth.uid() then raise exception 'Il proprietario non va aggiunto come membro'; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception 'Utente non trovato'; end if;

  insert into public.context_members(context_id, user_id, role, invited_by)
  values (p_context_id, p_user_id, p_role, auth.uid())
  on conflict (context_id, user_id) do update set role = excluded.role, updated_at = now()
  returning * into saved_member;
  return saved_member;
end;
$$;

revoke all on function public.search_context_users(text) from public;
revoke all on function public.list_context_members_detailed(uuid) from public;
revoke all on function public.set_context_member(uuid, uuid, text) from public;
grant execute on function public.search_context_users(text) to authenticated;
grant execute on function public.list_context_members_detailed(uuid) to authenticated;
grant execute on function public.set_context_member(uuid, uuid, text) to authenticated;
