-- Nebbia di guerra: il DM può oscurare delle caselle della mappa.
-- Estende il vincolo dei tipi di cella di game_map_cells con 'fog'. Migrazione additiva.
begin;

alter table public.game_map_cells drop constraint if exists game_map_cells_cell_type_check;
alter table public.game_map_cells
  add constraint game_map_cells_cell_type_check check (cell_type in ('difficult','obstacle','fog'));

commit;
