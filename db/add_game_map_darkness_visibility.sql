-- Illuminazione ambientale e zone d'ombra per le mappe tattiche.
-- Migrazione additiva da applicare dopo add_game_map_fog_of_war.sql e add_game_map_lights.sql.
begin;

alter table public.game_maps
  add column if not exists ambient_darkness boolean not null default false;

alter table public.game_map_cells drop constraint if exists game_map_cells_cell_type_check;
alter table public.game_map_cells
  add constraint game_map_cells_cell_type_check
  check (cell_type in ('difficult','obstacle','fog','darkness'));

commit;
