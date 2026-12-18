-- Mappe senza immagine e celle escluse dal piano di gioco.
-- Da applicare dopo add_game_map_darkness_visibility.sql.
begin;

alter table public.game_maps
  add column if not exists background_color text not null default '#465443';

alter table public.game_maps
  drop constraint if exists game_maps_background_color_check;
alter table public.game_maps
  add constraint game_maps_background_color_check
  check (background_color ~ '^#[0-9A-Fa-f]{6}$');

alter table public.game_map_cells
  drop constraint if exists game_map_cells_cell_type_check;
alter table public.game_map_cells
  add constraint game_map_cells_cell_type_check
  check (cell_type in ('difficult','obstacle','fog','darkness','void'));

commit;
