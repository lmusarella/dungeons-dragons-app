-- Ripara la creazione dei contesti su installazioni che hanno policy RLS precedenti.
-- L'owner non arriva mai dal client: viene sempre ricavato dal JWT autenticato.

alter table public.contexts add column if not exists cover_image_url text;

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

revoke all on function public.create_owned_context(text, text, text, text, text) from public;
grant execute on function public.create_owned_context(text, text, text, text, text) to authenticated;

drop policy if exists contexts_insert_owner on public.contexts;
create policy contexts_insert_owner on public.contexts for insert to authenticated
  with check (owner_user_id = auth.uid());

grant select, insert, update, delete on public.contexts to authenticated;
