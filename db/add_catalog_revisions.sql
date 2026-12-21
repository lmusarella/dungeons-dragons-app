-- Revisioni leggere per la cache IndexedDB dei cataloghi statici.
BEGIN;

CREATE TABLE IF NOT EXISTS public.catalog_revisions (
  table_name text PRIMARY KEY,
  revision bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.catalog_revisions ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.catalog_revisions TO authenticated;
DROP POLICY IF EXISTS catalog_revisions_read ON public.catalog_revisions;
CREATE POLICY catalog_revisions_read ON public.catalog_revisions FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.bump_catalog_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.catalog_revisions(table_name, revision, updated_at)
  VALUES (TG_TABLE_NAME, 1, now())
  ON CONFLICT (table_name) DO UPDATE
    SET revision = public.catalog_revisions.revision + 1, updated_at = now();
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  IF TG_OP = 'TRUNCATE' THEN RETURN NULL; END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  catalog_table text;
BEGIN
  FOREACH catalog_table IN ARRAY ARRAY[
    'shared_classes','shared_subclasses','shared_species','shared_species_variants',
    'shared_backgrounds','shared_features','shared_feats','shared_fighting_styles',
    'shared_spells','shared_items','shared_creatures',
    'shared_grants','shared_choice_groups','shared_choice_options','shared_choice_progression',
    'shared_resource_pools','shared_resource_providers','shared_resource_actions'
  ] LOOP
    IF to_regclass('public.' || catalog_table) IS NOT NULL THEN
      INSERT INTO public.catalog_revisions(table_name) VALUES (catalog_table)
      ON CONFLICT (table_name) DO NOTHING;
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', 'catalog_revision_touch', catalog_table);
      EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.bump_catalog_revision()', 'catalog_revision_touch', catalog_table);
    END IF;
  END LOOP;
END;
$$;

COMMIT;
