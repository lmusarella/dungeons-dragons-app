-- Gestione additiva dei dungeon composti da piu mappe/puzzle.
-- Le mappe nuove restano nascoste ai giocatori finche il master non le rivela.

alter table public.game_maps
  add column if not exists image_asset_path text,
  add column if not exists is_player_visible boolean not null default false,
  add column if not exists puzzle_x smallint not null default 0,
  add column if not exists puzzle_y smallint not null default 0,
  add column if not exists puzzle_rotation smallint not null default 0,
  add column if not exists fog_initialized boolean not null default false;
alter table public.game_maps add column if not exists initial_fog_enabled boolean not null default true;

alter table public.game_maps drop constraint if exists game_maps_asset_path_check;
alter table public.game_maps add constraint game_maps_asset_path_check
  check (image_asset_path is null or image_asset_path ~ '^img/map-templates/[A-Za-z0-9._/-]+$');

alter table public.game_maps drop constraint if exists game_maps_puzzle_rotation_check;
alter table public.game_maps add constraint game_maps_puzzle_rotation_check
  check (puzzle_rotation in (0,90,180,270));

-- Mantiene visibile la mappa attiva nelle stanze gia esistenti.
update public.game_maps set is_player_visible = true where is_active and not is_player_visible;

drop policy if exists gmap_read on public.game_maps;
create policy gmap_read on public.game_maps for select to authenticated
  using (
    dnd_game_private.is_game_master(room_id)
    or (is_player_visible and dnd_game_private.is_game_participant(room_id))
  );

create or replace function public.configure_game_map_piece(
  p_room_id uuid,
  p_map_id uuid,
  p_visible boolean,
  p_puzzle_x smallint,
  p_puzzle_y smallint,
  p_rotation smallint
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not dnd_game_private.is_game_master(p_room_id) then
    raise exception 'Solo il master puo configurare le mappe';
  end if;
  if p_rotation not in (0,90,180,270) then
    raise exception 'Rotazione non valida';
  end if;
  update public.game_maps
     set is_player_visible = p_visible,
         puzzle_x = p_puzzle_x,
         puzzle_y = p_puzzle_y,
         puzzle_rotation = p_rotation
   where room_id = p_room_id and id = p_map_id;
  if not found then raise exception 'Mappa non trovata'; end if;
end; $$;

revoke all on function public.configure_game_map_piece(uuid,uuid,boolean,smallint,smallint,smallint) from public;
grant execute on function public.configure_game_map_piece(uuid,uuid,boolean,smallint,smallint,smallint) to authenticated;

create or replace function public.initialize_game_map_fog(p_room_id uuid,p_map_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not dnd_game_private.is_game_master(p_room_id) then raise exception 'Solo il master puo inizializzare la nebbia'; end if;
  insert into public.game_map_cells(room_id,map_id,grid_x,grid_y,cell_type)
  select p_room_id,p_map_id,x,y,'fog'
  from public.game_maps m
  cross join lateral generate_series(0,m.grid_columns-1) x
  cross join lateral generate_series(0,m.grid_rows-1) y
  where m.room_id=p_room_id and m.id=p_map_id
  on conflict(map_id,grid_x,grid_y) do update set cell_type='fog';
  update public.game_maps set fog_initialized=true where room_id=p_room_id and id=p_map_id;
end; $$;
revoke all on function public.initialize_game_map_fog(uuid,uuid) from public;
grant execute on function public.initialize_game_map_fog(uuid,uuid) to authenticated;

-- Il trigger storico rendeva map_id immutabile anche per il master.
create or replace function dnd_game_private.game_token_validate()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_cols integer; v_rows integer; v_char_owner uuid;
begin
  select grid_columns,grid_rows into v_cols,v_rows from public.game_maps where id=NEW.map_id and room_id=NEW.room_id;
  if not found then raise exception 'Mappa inesistente'; end if;
  if NEW.grid_x::integer + NEW.size_columns::integer > v_cols or NEW.grid_y::integer + NEW.size_rows::integer > v_rows then raise exception 'Pedina fuori dalla griglia'; end if;
  if TG_OP='UPDATE' then
    if NEW.room_id <> OLD.room_id or NEW.id <> OLD.id or NEW.created_by <> OLD.created_by or
       (NEW.map_id <> OLD.map_id and not dnd_game_private.is_game_master(NEW.room_id)) then
      raise exception 'Non puoi spostare una pedina tra mappe';
    end if;
    if (select auth.uid()) is not null and not dnd_game_private.is_game_master(NEW.room_id) then
      if OLD.owner_user_id is distinct from (select auth.uid()) or
         (to_jsonb(NEW) - array['grid_x','grid_y','updated_at']) is distinct from (to_jsonb(OLD) - array['grid_x','grid_y','updated_at']) then
        raise exception 'Solo il master puo'' modificare i dati della pedina';
      end if;
    end if;
  end if;
  if NEW.token_type='character' then
    select c.user_id into v_char_owner from public.characters c where c.id=NEW.character_id;
    if v_char_owner is null or v_char_owner <> NEW.owner_user_id then raise exception 'La pedina non corrisponde al proprietario del personaggio'; end if;
    if not exists(select 1 from public.game_rooms r where r.id=NEW.room_id and r.master_user_id=NEW.owner_user_id)
       and not exists(select 1 from public.game_room_members m where m.room_id=NEW.room_id and m.user_id=NEW.owner_user_id and m.character_id=NEW.character_id and m.membership_status='joined') then
      raise exception 'Personaggio non assegnato a un membro attivo';
    end if;
  end if;
  return NEW;
end; $$;
