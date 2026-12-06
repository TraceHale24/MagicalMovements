-- Let the app's public (anon) key and signed-in users reach the tables through the API.
-- Newer Supabase projects don't grant this automatically for tables created in SQL.
-- Row level security policies from 0001 still decide which rows they can touch.

grant usage on schema public to anon, authenticated;

-- Supabase's defaults give these roles TRUNCATE/TRIGGER/REFERENCES, which the app never needs.
revoke truncate, trigger, references
  on public.parks, public.bathrooms, public.ratings, public.bathroom_rating_summaries
  from anon, authenticated;

-- Read access
grant select on public.parks, public.bathrooms, public.ratings to anon, authenticated;
grant select on public.bathroom_rating_summaries to anon, authenticated;

-- Ratings: insert only, and only these columns (id and created_at are always set by the database).
grant insert (bathroom_id, user_id, overall, cleanliness, wait_minutes, comment, user_name)
  on public.ratings to anon, authenticated;

-- No update or delete grants: ratings can't be edited or removed through the app.
