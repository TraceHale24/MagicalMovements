-- Sample ratings for testing: fills every park with believable, random ratings so the
-- restroom lists, "fastest" routing and Park Overview have something to show.
--
-- Run in the Supabase SQL Editor (role: postgres). Running it again adds another batch.
-- Every sample rating's name ends in "(sample)", so they're easy to remove later:
--
--   delete from public.ratings where user_name like '%(sample)';

with
-- Each park gets its own quality level so the overview ranking has a clear order.
park_bias(park_id, bias) as (
  values
    ('magic-kingdom',      0.4),
    ('animal-kingdom',     0.2),
    ('hollywood-studios', -0.1),
    ('epcot',             -0.3)
),
-- Each restroom gets its own quality and how many ratings it receives (0 to 8; about 1 in 6 gets none).
restroom as (
  select
    b.id,
    3.4 + p.bias + (random() - 0.5) * 1.6 as quality,
    case when random() < 0.17 then 0 else 1 + floor(random() * 8)::int end as n
  from public.bathrooms b
  join park_bias p on p.park_id = b.park_id
),
sample as (
  select
    r.id as bathroom_id,
    greatest(1, least(5, round(r.quality + (random() - 0.5) * 2)))::smallint as overall,
    greatest(1, least(5, round(r.quality + (random() - 0.5) * 2.4)))::smallint as cleanliness,
    floor(random() * random() * 20)::smallint as wait_minutes, -- mostly short, a few long waits
    (array[
      'Spotless and the line moved fast.',
      'A little crowded after the parade.',
      'Great AC, a nice break from the heat.',
      'Needed paper towels restocked.',
      'Hidden gem, barely anyone here.',
      'Long line midday, go early.',
      'Clean enough, nothing special.',
      'Family restroom was a lifesaver.',
      null, null
    ])[1 + floor(random() * 10)::int] as comment,
    (array['Ashley', 'Marcus', 'Priya', 'Dan', 'Jo', 'Sam', 'Lee', 'Rosa', 'Kenji', 'Tess'])[1 + floor(random() * 10)::int]
      || ' (sample)' as user_name,
    now() - random() * interval '10 days' as created_at
  from restroom r
  cross join lateral generate_series(1, r.n) g
)
insert into public.ratings (bathroom_id, overall, cleanliness, wait_minutes, comment, user_name, created_at)
select bathroom_id, overall, cleanliness, wait_minutes, comment, user_name, created_at
from sample;

-- What you just added, per park:
select b.park_id, count(r.id) as ratings, round(avg(r.overall), 2) as avg_overall
from public.ratings r
join public.bathrooms b on b.id = r.bathroom_id
where r.user_name like '%(sample)'
group by b.park_id
order by avg_overall desc;
