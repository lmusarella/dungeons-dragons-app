-- Abilita gli aggiornamenti realtime per nebbia, oscurità e punti luce.
-- Migrazione idempotente da applicare dopo add_game_map_fog_of_war.sql
-- e add_game_map_lights.sql.
begin;

alter table public.game_map_cells replica identity full;
alter table public.game_map_lights replica identity full;

do $$
declare
  v_table text;
begin
  foreach v_table in array array['game_map_cells', 'game_map_lights'] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end $$;

commit;
