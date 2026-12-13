-- Punti di illuminazione della mappa: luce (normale), fioca e intensa, con raggio in metri.
-- Migrazione additiva da applicare dopo db/extend_game_map_tactical_cells.sql.
begin;

create table if not exists public.game_map_lights (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null,
  map_id uuid not null,
  grid_x smallint not null check (grid_x >= 0),
  grid_y smallint not null check (grid_y >= 0),
  intensity text not null default 'normal' check (intensity in ('dim','normal','bright')),
  radius_m numeric(5,1) not null default 6 check (radius_m >= 1.5 and radius_m <= 150),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  constraint game_map_lights_map_room_fk foreign key (room_id,map_id)
    references public.game_maps(room_id,id) on delete cascade
);

create index if not exists game_map_lights_room_map_idx on public.game_map_lights(room_id,map_id);
alter table public.game_map_lights enable row level security;
grant select,insert,update,delete on public.game_map_lights to authenticated;

drop policy if exists game_map_lights_read on public.game_map_lights;
drop policy if exists game_map_lights_insert_master on public.game_map_lights;
drop policy if exists game_map_lights_update_master on public.game_map_lights;
drop policy if exists game_map_lights_delete_master on public.game_map_lights;
create policy game_map_lights_read on public.game_map_lights for select to authenticated
  using (dnd_game_private.is_game_participant(room_id));
create policy game_map_lights_insert_master on public.game_map_lights for insert to authenticated
  with check (dnd_game_private.is_game_master(room_id) and created_by=(select auth.uid()));
create policy game_map_lights_update_master on public.game_map_lights for update to authenticated
  using (dnd_game_private.is_game_master(room_id)) with check (dnd_game_private.is_game_master(room_id));
create policy game_map_lights_delete_master on public.game_map_lights for delete to authenticated
  using (dnd_game_private.is_game_master(room_id));

commit;
