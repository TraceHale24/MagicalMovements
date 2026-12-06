-- Magical Movements schema. Run in the Supabase SQL editor or with `supabase db push`.

create table if not exists public.parks (
  id text primary key,                -- 'magic-kingdom' | 'epcot' | 'hollywood-studios' | 'animal-kingdom'
  name text not null
);

create table if not exists public.bathrooms (
  id text primary key,
  park_id text not null references public.parks(id) on delete cascade,
  name text not null,
  land text not null,
  description text not null default '',
  x double precision not null,        -- meters east of the park origin (see src/data/parks.ts)
  y double precision not null,        -- meters north of the park origin
  node_id text not null,              -- walkway node the restroom connects to
  features text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists bathrooms_park_idx on public.bathrooms(park_id);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  bathroom_id text not null references public.bathrooms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  overall smallint not null check (overall between 1 and 5),
  cleanliness smallint not null check (cleanliness between 1 and 5),
  wait_minutes smallint not null check (wait_minutes between 0 and 120),
  comment text check (char_length(comment) <= 500),
  user_name text check (char_length(user_name) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists ratings_bathroom_idx on public.ratings(bathroom_id, created_at desc);

-- Per-restroom averages the app reads for the list and routing.
-- Wait times only count the last 7 days so the "fastest" pick reflects current crowds.
create or replace view public.bathroom_rating_summaries
with (security_invoker = true) as
select
  b.id as bathroom_id,
  b.park_id,
  count(r.id)::int as rating_count,
  round(avg(r.overall)::numeric, 2)::float as avg_overall,
  round(avg(r.cleanliness)::numeric, 2)::float as avg_cleanliness,
  round((avg(r.wait_minutes) filter (where r.created_at > now() - interval '7 days'))::numeric, 1)::float as avg_wait_minutes
from public.bathrooms b
left join public.ratings r on r.bathroom_id = b.id
group by b.id, b.park_id;

-- Row level security: anyone can read; anyone can add a rating (tighten to
-- authenticated users once you add sign-in); nobody can edit or delete via the API.
alter table public.parks enable row level security;
alter table public.bathrooms enable row level security;
alter table public.ratings enable row level security;

create policy "parks are public" on public.parks for select using (true);
create policy "bathrooms are public" on public.bathrooms for select using (true);
create policy "ratings are public" on public.ratings for select using (true);
create policy "anyone can rate" on public.ratings for insert with check (user_id is null or user_id = auth.uid());
