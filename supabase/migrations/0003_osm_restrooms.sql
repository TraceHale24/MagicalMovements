-- Restrooms now come from OpenStreetMap (scripts/import-osm.ts) and routing snaps
-- each restroom to the nearest path itself, so the hand-picked walkway node is gone.

alter table public.bathrooms add column if not exists osm_id text;  -- e.g. 'node/123456'
alter table public.bathrooms drop column if exists node_id;
