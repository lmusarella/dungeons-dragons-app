-- Registro realtime estendibile della stanza: chat, tiri, spostamenti e futuri eventi.
BEGIN;

CREATE TABLE IF NOT EXISTS public.game_room_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  map_id uuid NULL REFERENCES public.game_maps(id) ON DELETE SET NULL,
  author_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('dice_roll', 'token_move', 'chat', 'system')),
  summary text NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 1 AND 500),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  client_event_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, client_event_id)
);

CREATE INDEX IF NOT EXISTS game_room_events_room_created_idx
  ON public.game_room_events(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS game_room_events_author_idx
  ON public.game_room_events(author_user_id);

ALTER TABLE public.game_room_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.game_room_events TO authenticated;

DROP POLICY IF EXISTS game_room_events_read ON public.game_room_events;
CREATE POLICY game_room_events_read ON public.game_room_events
  FOR SELECT TO authenticated
  USING (dnd_game_private.is_game_participant(room_id));

CREATE OR REPLACE FUNCTION public.record_game_room_event(
  p_room_id uuid,
  p_map_id uuid,
  p_event_type text,
  p_summary text,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_client_event_id uuid DEFAULT gen_random_uuid()
)
RETURNS public.game_room_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  saved public.game_room_events;
  safe_client_event_id uuid := coalesce(p_client_event_id, gen_random_uuid());
BEGIN
  IF (SELECT auth.uid()) IS NULL OR NOT dnd_game_private.is_game_participant(p_room_id) THEN
    RAISE EXCEPTION 'Non puoi scrivere nel registro di questa stanza';
  END IF;
  IF p_event_type NOT IN ('dice_roll', 'token_move', 'chat', 'system') THEN
    RAISE EXCEPTION 'Tipo evento non supportato';
  END IF;
  IF char_length(btrim(coalesce(p_summary, ''))) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Il testo deve contenere da 1 a 500 caratteri';
  END IF;
  IF p_map_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.game_maps WHERE id = p_map_id AND room_id = p_room_id
  ) THEN
    RAISE EXCEPTION 'La mappa non appartiene alla stanza';
  END IF;

  INSERT INTO public.game_room_events (
    room_id, map_id, author_user_id, event_type, summary, payload, client_event_id
  ) VALUES (
    p_room_id, p_map_id, (SELECT auth.uid()), p_event_type, btrim(p_summary), coalesce(p_payload, '{}'::jsonb), safe_client_event_id
  )
  ON CONFLICT (room_id, client_event_id) DO UPDATE
    SET client_event_id = EXCLUDED.client_event_id
  RETURNING * INTO saved;
  RETURN saved;
END;
$$;

REVOKE ALL ON FUNCTION public.record_game_room_event(uuid, uuid, text, text, jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_game_room_event(uuid, uuid, text, text, jsonb, uuid) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'game_room_events'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.game_room_events;
  END IF;
END;
$$;

COMMIT;
